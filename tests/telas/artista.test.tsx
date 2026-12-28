import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarIndice } from '../../src/api/indice'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import {
  BancoDoUsuario,
  type ItemDaBiblioteca,
  type RetratoDeAlbum,
} from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import albumOkComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import artistaBeyonce from '../fixtures/musicbrainz/artista-beyonce.json'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import buscaArtistas from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import { paginasDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import linksRadiohead from '../fixtures/wikidata/links-radiohead.json'
import bioEn from '../fixtures/wikipedia/bio-radiohead-en.json'
import bioPt from '../fixtures/wikipedia/bio-radiohead-pt.json'
import { servidor } from '../msw/servidor'
import { irPara, rotaAtual } from '../endereco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const BEYONCE = '859d0860-d480-4efd-970c-c05d5f1776b8'
const THOM_YORKE = '8ed2e0b3-aa4c-4e13-bec3-dc7393ed4d6b'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const FOTO = 'Radiohead em 2016.jpg'
const endereco = (caminho: string) => new URL(caminho, location.href).href

let cache: Cache
/** Um banco do usuário por teste. */
let banco: BancoDoUsuario
/** Pedidos à Wikipedia, para conferir que a bio só vem quando a aba abre. */
let pedidosAWikipedia: URL[]

beforeEach(() => {
  cache = new Cache('teste-artista')
  banco = new BancoDoUsuario(`teste-artista-usuario-${crypto.randomUUID()}`)
  pedidosAWikipedia = []
  servidor.use(
    http.get('https://www.wikidata.org/w/api.php', () =>
      HttpResponse.json(linksRadiohead),
    ),
    http.get(
      'https://:lingua.wikipedia.org/w/api.php',
      ({ request, params }) => {
        pedidosAWikipedia.push(new URL(request.url))
        return HttpResponse.json(params.lingua === 'pt' ? bioPt : bioEn)
      },
    ),
    http.get(endereco('/indice-de-teste.json'), () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/artist', () =>
      HttpResponse.json(buscaArtistas),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group/:id', ({ params }) =>
      params.id === OK_COMPUTER
        ? HttpResponse.json(albumOkComputer)
        : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
    // A discografia do Radiohead, página pelo offset; outro artista, vazia.
    http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
      const url = new URL(request.url)
      const offset = Number(url.searchParams.get('offset') ?? 0)
      const pagina = paginasDaRadiohead.find(
        (p) => p['release-group-offset'] === offset,
      )
      return url.searchParams.get('artist') === RADIOHEAD && pagina
        ? HttpResponse.json(pagina)
        : HttpResponse.json({ 'release-group-count': 0, 'release-groups': [] })
    }),
    // A foto do Radiohead no Wikidata, no formato da consulta SPARQL.
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({
        results: {
          bindings: [
            {
              mbid: { value: RADIOHEAD },
              foto: {
                value: `http://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(FOTO)}`,
              },
            },
          ],
        },
      }),
    ),
    http.get('https://api.listenbrainz.org/1/popularity/*', () =>
      HttpResponse.json([]),
    ),
    // Só o Radiohead e a Beyoncé existem; outro MBID responde 404.
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', ({ params }) =>
      params.mbid === RADIOHEAD
        ? HttpResponse.json(artistaRadiohead)
        : params.mbid === BEYONCE
          ? HttpResponse.json(artistaBeyonce)
          : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrirApp(hash: string) {
  irPara(hash)
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0) },
    esperaBaseMs: 0,
  })
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
    />,
  )
  return userEvent.setup()
}

const titulo = () =>
  screen.findByRole('heading', { level: 1, name: 'Radiohead' })
const abas = () =>
  within(
    screen.getByRole('tablist', { name: 'Seções do artista' }),
  ).getAllByRole('tab')
const aba = (nome: string) => screen.getByRole('tab', { name: nome })

describe('cabeçalho do artista (F1-6)', () => {
  it('/artista/<mbid> mostra o nome, o país e o tipo, e o título da aba do navegador', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    expect(await titulo()).toBeInTheDocument()
    expect(screen.getByText('Reino Unido • Banda')).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Radiohead · Discoteca'))
  })

  it('a foto do Wikidata aparece como LP', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    const foto = await screen.findByRole('img', { name: 'Foto de Radiohead' })
    expect(foto).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent(FOTO)),
    )
  })

  it('outro artista recomeça a página: a foto que falhou no anterior não some no seguinte', async () => {
    const fotoDaBeyonce = 'Beyoncé em 2023.jpg'
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json({
          results: {
            bindings: [RADIOHEAD, BEYONCE].map((mbid, i) => ({
              mbid: { value: mbid },
              foto: {
                value: `http://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent([FOTO, fotoDaBeyonce][i])}`,
              },
            })),
          },
        }),
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}`)
    fireEvent.error(
      await screen.findByRole('img', { name: 'Foto de Radiohead' }),
    )

    irPara(`/artista/${BEYONCE}`)

    expect(
      await screen.findByRole('img', { name: 'Foto de Beyoncé' }),
    ).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent(fotoDaBeyonce)),
    )
  })

  it('chega pela busca: escolher o artista abre a página dele', async () => {
    const usuario = abrirApp('/')
    await usuario.type(
      screen.getByRole('combobox', {
        name: 'Buscar artistas, álbuns e músicas',
      }),
      'radiohead',
    )
    await screen.findByRole('option', { name: /^Radiohead,/ })
    await usuario.keyboard('{ArrowDown}{Enter}')

    expect(await titulo()).toBeInTheDocument()
  })

  it('MBID que o MusicBrainz não conhece: artista não encontrado', async () => {
    abrirApp('/artista/nao-existe')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Artista não encontrado',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar ao Início' }),
    ).toBeInTheDocument()
  })

  it('um link cortado também não foi encontrado, sem Tentar de novo', async () => {
    // Num id sem a forma de um id, o MusicBrainz responde 400.
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/artist/:mbid', () =>
        HttpResponse.json({ error: 'Invalid mbid.' }, { status: 400 }),
      ),
    )
    abrirApp('/artista/a74b1b7f-71a5')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Artista não encontrado',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
  })

  it('com o MusicBrainz fora, mostra o aviso com Tentar de novo', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/artist/:mbid',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )
    await banco.seguidos.put({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      seguidoEm: '2026-12-10T12:00:00.000Z',
    })
    abrirApp(`/artista/${RADIOHEAD}`)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.',
    )
    // O nome guardado e a saída (decisão 0053).
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Radiohead' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar para Início' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    ).toBeInTheDocument()
  })
})

describe('Seguir (Fase 6)', () => {
  it('o botão segue e deixa de seguir, e o Desfazer volta atrás', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}`)
    const botao = await screen.findByRole('button', {
      name: 'Seguir',
    })
    await usuario.click(botao)
    expect(
      await screen.findByRole('button', { name: 'Seguindo' }),
    ).toBeInTheDocument()
    expect((await banco.seguidos.get(RADIOHEAD))?.nome).toBe('Radiohead')
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await waitFor(async () =>
      expect(await banco.seguidos.get(RADIOHEAD)).toBeUndefined(),
    )
  })
})

describe('abas do artista (decisão 0017)', () => {
  it('abre na Visão geral, com as cinco abas', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)
    await titulo()

    expect(abas().map((a) => a.textContent)).toEqual([
      'Visão geral',
      'Discografia',
      'Jornada',
      'Carreira',
      'Biografia',
    ])
    expect(aba('Visão geral')).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByRole('tabpanel', { name: 'Visão geral' }),
    ).toBeInTheDocument()
  })

  it('cada aba tem endereço: #/artista/<mbid>/discografia abre a Discografia', async () => {
    abrirApp(`/artista/${RADIOHEAD}/discografia`)
    await titulo()

    expect(aba('Discografia')).toHaveAttribute('aria-selected', 'true')
    expect(aba('Visão geral')).toHaveAttribute('aria-selected', 'false')
    expect(
      screen.getByRole('tabpanel', { name: 'Discografia' }),
    ).toBeInTheDocument()
  })

  it('/artista/<mbid>/jornada abre a Jornada', async () => {
    abrirApp(`/artista/${RADIOHEAD}/jornada`)
    await titulo()

    expect(aba('Jornada')).toHaveAttribute('aria-selected', 'true')
    expect(rotaAtual()).toBe(`/artista/${RADIOHEAD}/jornada`)
  })

  it('uma aba que não existe mostra a página não encontrada', async () => {
    abrirApp(`/artista/${RADIOHEAD}/discos`)

    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()
  })

  it('o clique troca a aba e o endereço, e o foco fica na aba', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}`)
    await titulo()

    await usuario.click(aba('Biografia'))

    expect(aba('Biografia')).toHaveAttribute('aria-selected', 'true')
    expect(rotaAtual()).toBe(`/artista/${RADIOHEAD}/biografia`)
    expect(
      screen.getByRole('tabpanel', { name: 'Biografia' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(aba('Biografia')).toHaveFocus())
  })

  it('setas, Home e End andam entre as abas; só a selecionada entra no Tab', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}`)
    await titulo()
    expect(abas().map((a) => a.tabIndex)).toEqual([0, -1, -1, -1, -1])

    aba('Visão geral').focus()
    await usuario.keyboard('{ArrowRight}')
    expect(aba('Discografia')).toHaveFocus()
    expect(aba('Discografia')).toHaveAttribute('aria-selected', 'true')
    expect(abas().map((a) => a.tabIndex)).toEqual([-1, 0, -1, -1, -1])

    await usuario.keyboard('{End}')
    expect(aba('Biografia')).toHaveFocus()
    await usuario.keyboard('{ArrowRight}')
    expect(aba('Visão geral')).toHaveFocus()
    await usuario.keyboard('{ArrowLeft}')
    expect(aba('Biografia')).toHaveFocus()
    await usuario.keyboard('{Home}')
    expect(aba('Visão geral')).toHaveFocus()
    expect(rotaAtual()).toBe(`/artista/${RADIOHEAD}`)
  })
})

describe('Voltar (DESIGN.md, Navigation)', () => {
  it('quem entra direto volta ao Início', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}`)
    await titulo()

    await usuario.click(
      screen.getByRole('link', { name: 'Voltar para Início' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
  })

  it('quem veio do álbum volta ao álbum, com o nome dele no botão', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await screen.findByRole('link', { name: 'Radiohead' }))
    await titulo()

    const voltar = screen.getByRole('button', {
      name: 'Voltar para OK Computer',
    })
    expect(voltar).toHaveTextContent('OK Computer')
    await usuario.click(voltar)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
  })

  it('trocar de aba não entra no caminho: Voltar continua levando ao álbum', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await screen.findByRole('link', { name: 'Radiohead' }))
    await titulo()

    await usuario.click(aba('Discografia'))
    await usuario.click(aba('Biografia'))
    await usuario.click(
      screen.getByRole('button', { name: 'Voltar para OK Computer' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
  })
})

describe('Visão geral (decisão 0017)', () => {
  const painel = () => screen.getByRole('tabpanel', { name: 'Visão geral' })

  it('os discos de estúdio originais em ordem de lançamento, cada um levando ao álbum', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    const secao = await screen.findByRole('region', {
      name: 'Discos de estúdio',
    })
    const discos = await within(secao).findAllByRole('link')
    // Cada capa diz a posição na carreira, a mesma do Nº da Discografia (F4).
    expect(discos.map((d) => d.getAttribute('aria-label'))).toEqual([
      'Pablo Honey, disco 1, 1993',
      // A fonte diz 1994, a data de uma promocional (decisão 0072).
      'The Bends, disco 2, 1995',
      'OK Computer, disco 3, 1997',
      'Kid A, disco 4, 2000',
      'Amnesiac, disco 5, 2001',
      'Hail to the Thief, disco 6, 2003',
      'In Rainbows, disco 7, 2007',
      'The King of Limbs, disco 8, 2011',
      'A Moon Shaped Pool, disco 9, 2016',
    ])
    expect(discos[6]).toHaveTextContent('In Rainbows7 · 2007')
    expect(discos[2]).toHaveAttribute('href', `/album/${OK_COMPUTER}`)
  })

  it('a faixa resume os discos de estúdio, embaixo do país e do tipo (F1)', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    const faixa = await screen.findByRole('region', { name: 'Radiohead' })
    expect(
      await within(faixa).findByText('9 discos de estúdio, de 1993 a 2016'),
    ).toBeInTheDocument()
  })

  it('a Ficha de uma banda: origem, formação, integrantes com link e gêneros', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    const ficha = await screen.findByRole('complementary', {
      name: 'Ficha do artista',
    })
    const valor = (rotulo: string) =>
      within(ficha).getByText(rotulo, { selector: 'dt' }).nextElementSibling
    expect(valor('Origem')).toHaveTextContent('Abingdon-on-Thames')
    expect(valor('Formação')).toHaveTextContent('1991')
    expect(valor('Gêneros')).toHaveTextContent(/rock alternativo/)
    expect(
      within(ficha).getByRole('link', { name: 'Thom Yorke' }),
    ).toHaveAttribute('href', `/artista/${THOM_YORKE}`)
    expect(within(ficha).queryByText('Nascimento')).not.toBeInTheDocument()
  })

  it('a Ficha de uma pessoa diz Nascimento, com a data por extenso', async () => {
    abrirApp(`/artista/${BEYONCE}`)

    const ficha = await screen.findByRole('complementary', {
      name: 'Ficha do artista',
    })
    const valor = (rotulo: string) =>
      within(ficha).getByText(rotulo, { selector: 'dt' }).nextElementSibling
    expect(valor('Nascimento')).toHaveTextContent('4 set 1981')
    expect(valor('Origem')).toHaveTextContent('Houston')
    expect(valor('Grupos')).toHaveTextContent(/Destiny’s Child/)
    expect(within(ficha).queryByText('Integrantes')).not.toBeInTheDocument()
  })

  it('os links ficam em Ouvir e Redes (F2)', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    const ficha = await screen.findByRole('complementary', {
      name: 'Ficha do artista',
    })
    const nomes = (grupo: string) =>
      within(within(ficha).getByRole('region', { name: grupo }))
        .getAllByRole('link')
        .map((l) => l.textContent)
    expect(nomes('Ouvir')).toEqual(['Spotify', 'Bandcamp', 'SoundCloud'])
    expect(nomes('Redes')).toEqual([
      'Site oficial',
      'Instagram',
      'X',
      'TikTok',
      'Facebook',
    ])
  })

  it('os links do artista abrem em outra aba, e dizem isso', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    const ficha = await screen.findByRole('complementary', {
      name: 'Ficha do artista',
    })
    const site = within(ficha).getByRole('link', {
      name: 'Site oficial (abre em outra aba)',
    })
    expect(site).toHaveAttribute('href', 'https://radiohead.com/')
    expect(site).toHaveAttribute('target', '_blank')
    expect(site).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('sem discos de estúdio, diz isso e leva à Discografia', async () => {
    const usuario = abrirApp(`/artista/${BEYONCE}`)
    await screen.findByRole('tabpanel', { name: 'Visão geral' })

    expect(
      await within(painel()).findByText(
        'A Discoteca não tem discos de estúdio de Beyoncé.',
      ),
    ).toBeInTheDocument()
    await usuario.click(
      within(painel()).getByRole('link', {
        name: 'Ver a discografia completa',
      }),
    )
    expect(aba('Discografia')).toHaveAttribute('aria-selected', 'true')
  })

  it('com a discografia fora do ar, o aviso fica no painel e o cabeçalho continua', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/release-group',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}`)
    await screen.findByRole('tabpanel', { name: 'Visão geral' })

    expect(await within(painel()).findByRole('alert')).toHaveTextContent(
      'A Discoteca não conseguiu acessar',
    )
    expect(await titulo()).toBeInTheDocument()
  })
})

describe('Discografia (histórias 21 a 25)', () => {
  const tabela = () =>
    screen.findByRole('table', {
      name: 'Discografia de Radiohead em ordem de lançamento',
    })
  /** As linhas do corpo da tabela, cada uma como [Nº, Disco, Ano]; as colunas do registro têm testes próprios. */
  const linhas = (t: HTMLElement) =>
    within(t)
      .getAllByRole('row')
      .slice(1)
      .map((linha) =>
        within(linha)
          .getAllByRole('cell')
          .slice(0, 3)
          .map((c) => c.textContent),
      )
  const chip = (nome: RegExp) => screen.getByRole('button', { name: nome })

  it('por padrão, só os discos de estúdio originais, numerados na ordem', async () => {
    abrirApp(`/artista/${RADIOHEAD}/discografia`)

    const t = await tabela()
    expect(
      within(t)
        .getAllByRole('columnheader')
        .map((c) => c.textContent),
    ).toEqual(['Nº', 'Disco', 'Ano', 'Situação', 'Sua nota'])
    expect(linhas(t)).toEqual([
      ['1', 'Pablo Honey', '1993'],
      ['2', 'The Bends', '1995'],
      ['3', 'OK Computer', '1997'],
      ['4', 'Kid A', '2000'],
      ['5', 'Amnesiac', '2001'],
      ['6', 'Hail to the Thief', '2003'],
      ['7', 'In Rainbows', '2007'],
      ['8', 'The King of Limbs', '2011'],
      ['9', 'A Moon Shaped Pool', '2016'],
    ])
    expect(
      within(t).getByRole('link', { name: 'OK Computer' }),
    ).toHaveAttribute('href', `/album/${OK_COMPUTER}`)
    expect(chip(/^Álbuns de estúdio/)).toHaveAttribute('aria-pressed', 'true')
    expect(chip(/^Álbuns de estúdio/)).toHaveAccessibleName(
      'Álbuns de estúdio, 9',
    )
    expect(
      screen.getByText('9 álbuns de estúdio originais, em ordem de lançamento'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Voltar ao padrão' }),
    ).not.toBeInTheDocument()
  })

  it('um chip por tipo, com a contagem; as contagens somam os 108 lançamentos', async () => {
    abrirApp(`/artista/${RADIOHEAD}/discografia`)
    await tabela()

    const filtro = screen.getByRole('group', { name: 'Mostrar' })
    expect(
      within(filtro)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual([
      'Álbuns de estúdio, 9',
      'EPs, 8',
      'Singles, 39',
      'Coletâneas, 9',
      'Ao vivo, 22',
      'Trilhas sonoras, 2',
      'Remixes, 15',
      'Outros, 4',
    ])
  })

  it('os tipos ligados se somam, na ordem de lançamento, com o tipo escrito e sem número', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)
    const t = await tabela()

    await usuario.click(chip(/^EPs/))

    expect(chip(/^EPs/)).toHaveAttribute('aria-pressed', 'true')
    const titulos = linhas(t).map(([, disco]) => disco)
    expect(titulos).toHaveLength(17)
    const ep = titulos.indexOf('My Iron LungEP')
    expect(ep).toBeGreaterThan(titulos.indexOf('Pablo Honey'))
    expect(ep).toBeLessThan(titulos.indexOf('The Bends'))
    expect(linhas(t)[ep]).toEqual(['', 'My Iron LungEP', '1994'])
    expect(
      screen.getByText('17 discos, em ordem de lançamento'),
    ).toBeInTheDocument()
  })

  it('Voltar ao padrão aparece fora do padrão e devolve só os de estúdio', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)
    const t = await tabela()
    await usuario.click(chip(/^EPs/))
    await usuario.click(chip(/^Álbuns de estúdio/))

    expect(linhas(t)).toHaveLength(8)
    await usuario.click(
      screen.getByRole('button', { name: 'Voltar ao padrão' }),
    )

    expect(linhas(t)).toHaveLength(9)
    expect(chip(/^EPs/)).toHaveAttribute('aria-pressed', 'false')
    // O botão some; o foco vai para o chip do padrão, não para o nada.
    expect(chip(/^Álbuns de estúdio/)).toHaveFocus()
  })

  it('sem nenhum tipo marcado, a tabela dá lugar a um aviso', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)
    await tabela()
    await usuario.click(chip(/^Álbuns de estúdio/))

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.getByText(
        'Nenhum tipo marcado. Marque um tipo para ver os discos.',
      ),
    ).toBeInTheDocument()
  })

  it('sem nenhum lançamento no MusicBrainz, diz isso sem mostrar filtro', async () => {
    abrirApp(`/artista/${BEYONCE}/discografia`)

    expect(
      await screen.findByText(
        'A Discoteca não tem discos oficiais de Beyoncé.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Mostrar' }),
    ).not.toBeInTheDocument()
  })

  it('com mais de 600 lançamentos, diz quantos o MusicBrainz tem e quantos aparecem', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
        const offset = Number(
          new URL(request.url).searchParams.get('offset') ?? 0,
        )
        const pagina = paginasDaRadiohead[0]
        return HttpResponse.json({
          ...pagina,
          'release-group-count': 700,
          'release-group-offset': offset,
          'release-groups': pagina['release-groups'].map((g) => ({
            ...g,
            id: `${offset}-${g.id}`,
          })),
        })
      }),
    )
    abrirApp(`/artista/${RADIOHEAD}/discografia`)

    expect(
      await screen.findByText(
        'São 700 lançamentos oficiais; a Discoteca mostra só 600, e algum disco pode ficar de fora.',
      ),
    ).toBeInTheDocument()
  })
})

describe('Biografia (decisão 0017)', () => {
  const painel = () => screen.getByRole('tabpanel', { name: 'Biografia' })

  it('o artigo em português existe mas volta sem texto: cai para o inglês', async () => {
    servidor.use(
      http.get('https://pt.wikipedia.org/w/api.php', () =>
        HttpResponse.json({
          batchcomplete: true,
          query: { pages: [{ pageid: 1, ns: 0, title: 'Radiohead' }] },
        }),
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })

    expect(
      await within(painel()).findByText(/^Radiohead are an English rock band/),
    ).toBeInTheDocument()
  })

  it('o artigo da Wikipedia em português, com as seções e sem referências', async () => {
    abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })

    expect(
      await within(painel()).findByText(/^Radiohead é uma banda britânica/),
    ).toBeInTheDocument()
    expect(
      within(painel()).getByRole('heading', { level: 2, name: 'Biografia' }),
    ).toBeInTheDocument()
    expect(
      within(painel()).getByRole('heading', { level: 3, name: 'História' }),
    ).toBeInTheDocument()
    expect(
      within(painel()).getByRole('heading', {
        level: 4,
        name: 'Formação e primeiros anos (1985-1991)',
      }),
    ).toBeInTheDocument()
    expect(
      within(painel()).queryByRole('heading', { name: 'Referências' }),
    ).not.toBeInTheDocument()
    expect(within(painel()).queryByText(/em inglês/)).not.toBeInTheDocument()
  })

  it('credita a Wikipedia e a licença, com link para o artigo', async () => {
    abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })
    await within(painel()).findByText(/^Radiohead é uma banda britânica/)

    expect(
      within(painel()).getByRole('link', {
        name: 'Radiohead, na Wikipedia (abre em outra aba)',
      }),
    ).toHaveAttribute('href', 'https://pt.wikipedia.org/wiki/Radiohead')
    expect(
      within(painel()).getByRole('link', {
        name: 'CC BY-SA 4.0 (abre em outra aba)',
      }),
    ).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR',
    )
  })

  it('sem artigo em português, o inglês com o aviso (história 62)', async () => {
    servidor.use(
      http.get('https://www.wikidata.org/w/api.php', () =>
        HttpResponse.json({
          entities: {
            Q44190: {
              sitelinks: { enwiki: { site: 'enwiki', title: 'Radiohead' } },
            },
          },
        }),
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })

    expect(
      await within(painel()).findByText(/^Radiohead are an English rock band/),
    ).toBeInTheDocument()
    expect(
      within(painel()).getByText(
        'Em inglês: a Wikipedia em português ainda não tem este artigo.',
      ),
    ).toBeInTheDocument()
  })

  it('sem artigo em nenhuma das duas, diz isso', async () => {
    servidor.use(
      http.get('https://www.wikidata.org/w/api.php', () =>
        HttpResponse.json({ entities: { Q44190: { sitelinks: {} } } }),
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })

    expect(
      await within(painel()).findByText(
        'A Discoteca ainda não tem uma biografia de Radiohead.',
      ),
    ).toBeInTheDocument()
  })

  it('o índice "Nesta página" leva o foco ao título da seção (F6)', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })
    await within(painel()).findByText(/^Radiohead é uma banda britânica/)

    const indice = within(painel()).getByRole('navigation', {
      name: 'Nesta página',
    })
    const itens = within(indice).getAllByRole('button')
    expect(itens.map((b) => b.textContent)).toEqual(
      expect.arrayContaining(['História', 'Estilo', 'Membros']),
    )
    // Só as seções principais (h3) entram no índice.
    expect(
      within(indice).queryByRole('button', {
        name: 'Formação e primeiros anos (1985-1991)',
      }),
    ).not.toBeInTheDocument()

    await usuario.click(within(indice).getByRole('button', { name: 'Membros' }))
    expect(
      within(painel()).getByRole('heading', { level: 3, name: 'Membros' }),
    ).toHaveFocus()
  })

  it('Voltar ao topo, no fim do artigo, leva o foco de volta às abas (F6)', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/biografia`)
    await screen.findByRole('tabpanel', { name: 'Biografia' })
    await within(painel()).findByText(/^Radiohead é uma banda britânica/)

    await usuario.click(
      within(painel()).getByRole('button', { name: 'Voltar ao topo' }),
    )
    expect(aba('Biografia')).toHaveFocus()
  })

  it('a bio só é buscada quando a aba abre', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}`)
    await screen.findByRole('complementary', { name: 'Ficha do artista' })
    expect(pedidosAWikipedia).toHaveLength(0)

    await usuario.click(aba('Biografia'))

    await within(painel()).findByText(/^Radiohead é uma banda britânica/)
    expect(pedidosAWikipedia).toHaveLength(1)
  })
})

const RETRATO_OK_COMPUTER: RetratoDeAlbum = {
  albumId: OK_COMPUTER,
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: RADIOHEAD,
  ano: 1997,
}
const KID_A = 'e75c0549-ad55-39e3-8025-c72c5d4a3c5d'
const QUANDO = '2026-12-01T12:00:00.000Z'

/** Um item da biblioteca já gravado, como se o usuário o tivesse feito. */
function itemDe(
  retrato: RetratoDeAlbum,
  campos: Partial<ItemDaBiblioteca>,
): ItemDaBiblioteca {
  return {
    albumId: retrato.albumId,
    retrato,
    criadoEm: QUANDO,
    alteradoEm: QUANDO,
    ...campos,
  }
}

describe('registro pela Discografia (F1-7, decisão 0019)', () => {
  const situacao = () =>
    screen.findByRole('button', { name: /^Situação de OK Computer/ })
  const suaNota = () =>
    screen.findByRole('button', { name: /^Sua nota de OK Computer/ })
  const coracao = () =>
    screen.findByRole('button', { name: 'Favoritar o álbum OK Computer' })
  const aviso = () => screen.getByRole('status')
  const item = () => banco.biblioteca.get(OK_COMPUTER)

  it('cada linha tem a Situação, Sua nota e o ♥, vazios no começo', async () => {
    abrirApp(`/artista/${RADIOHEAD}/discografia`)

    const t = await screen.findByRole('table')
    expect(
      within(t)
        .getAllByRole('columnheader')
        .map((c) => c.textContent),
    ).toEqual(['Nº', 'Disco', 'Ano', 'Situação', 'Sua nota'])
    expect(await situacao()).toHaveAccessibleName(
      'Situação de OK Computer: Sem situação',
    )
    expect(await suaNota()).toHaveAccessibleName(
      'Sua nota de OK Computer: Sem nota',
    )
    expect(await coracao()).toHaveAttribute('aria-pressed', 'false')
  })

  it('a situação escolhida no menu fica no banco, com o retrato do disco', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)

    await usuario.click(await situacao())
    await usuario.click(screen.getByRole('menuitemradio', { name: 'Ouvindo' }))

    await waitFor(async () =>
      expect(await item()).toMatchObject({
        situacao: 'ouvindo',
        retrato: RETRATO_OK_COMPUTER,
      }),
    )
    await waitFor(async () =>
      expect(await situacao()).toHaveAccessibleName(
        'Situação de OK Computer: Ouvindo',
      ),
    )
  })

  it('Ouvido abre o diálogo; salvar registra a escuta, a nota vira Sua nota e o Desfazer volta tudo', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)

    await usuario.click(await situacao())
    await usuario.click(
      screen.getByRole('menuitem', { name: 'Ouvido: registrar a escuta' }),
    )
    const dialogo = await screen.findByRole('dialog', {
      name: 'Registrar escuta',
    })
    await usuario.click(
      within(dialogo).getByRole('slider', { name: 'Sua nota' }),
    )
    await usuario.keyboard('{End}')
    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Salvar escuta' }),
    )

    await waitFor(async () =>
      expect(await situacao()).toHaveAccessibleName(
        'Situação de OK Computer: Ouvido',
      ),
    )
    expect(await suaNota()).toHaveAccessibleName(
      'Sua nota de OK Computer: 5 de 5 estrelas',
    )
    expect(await banco.escutas.count()).toBe(1)
    expect(aviso()).toHaveTextContent(
      'Escuta de OK Computer registrada. Sua nota agora é 5.',
    )

    await usuario.click(
      within(aviso()).getByRole('button', { name: 'Desfazer' }),
    )

    await waitFor(async () =>
      expect(await situacao()).toHaveAccessibleName(
        'Situação de OK Computer: Sem situação',
      ),
    )
    expect(await banco.escutas.count()).toBe(0)
    expect(await item()).toBeUndefined()
  })

  it('num disco Ouvido, editar a última escuta e excluí-la devolve a situação guardada', async () => {
    await banco.biblioteca.put(
      itemDe(RETRATO_OK_COMPUTER, { situacao: 'quero-ouvir' }),
    )
    await banco.escutas.bulkPut([
      {
        id: 'antiga',
        albumId: OK_COMPUTER,
        data: '2026-11-02',
        retrato: RETRATO_OK_COMPUTER,
        criadoEm: QUANDO,
        alteradoEm: QUANDO,
      },
      {
        id: 'recente',
        albumId: OK_COMPUTER,
        data: '2026-11-20',
        nota: 4,
        resenha: 'Melhor que da primeira vez.',
        retrato: RETRATO_OK_COMPUTER,
        criadoEm: QUANDO,
        alteradoEm: QUANDO,
      },
    ])
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)

    expect(await situacao()).toHaveAccessibleName(
      'Situação de OK Computer: Ouvido',
    )
    await usuario.click(await situacao())
    await usuario.click(
      screen.getByRole('menuitem', { name: 'Editar a última escuta' }),
    )
    const dialogo = await screen.findByRole('dialog', { name: 'Editar escuta' })
    expect(within(dialogo).getByLabelText('Quando você ouviu')).toHaveValue(
      '2026-11-20',
    )
    expect(within(dialogo).getByLabelText('Resenha (opcional)')).toHaveValue(
      'Melhor que da primeira vez.',
    )
    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Excluir escuta' }),
    )

    await waitFor(() =>
      expect(aviso()).toHaveTextContent('Escuta de OK Computer apagada.'),
    )
    expect(await banco.escutas.get('recente')).toBeUndefined()
    // Ainda há a escuta antiga: o disco continua Ouvido.
    expect(await situacao()).toHaveAccessibleName(
      'Situação de OK Computer: Ouvido',
    )
  })

  it('o ♥ do álbum fica no banco e tem Desfazer', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)

    await usuario.click(await coracao())

    await waitFor(async () =>
      expect(await coracao()).toHaveAttribute('aria-pressed', 'true'),
    )
    expect((await item())?.favorito).toBe(true)
    expect(aviso()).toHaveTextContent('OK Computer está nos seus favoritos.')

    await usuario.click(
      within(aviso()).getByRole('button', { name: 'Desfazer' }),
    )
    await waitFor(async () =>
      expect(await coracao()).toHaveAttribute('aria-pressed', 'false'),
    )
    expect(await item()).toBeUndefined()
  })

  it('Sua nota pela célula salva no toque, sem marcar o disco como ouvido', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}/discografia`)

    await usuario.click(await suaNota())
    const painel = screen.getByRole('dialog', {
      name: 'Sua nota de OK Computer',
    })
    await usuario.click(
      painel.querySelector<HTMLElement>('[data-valor="3.5"]')!,
    )

    await waitFor(async () => expect((await item())?.nota).toBe(3.5))
    await waitFor(async () =>
      expect(await suaNota()).toHaveAccessibleName(
        'Sua nota de OK Computer: 3,5 de 5 estrelas',
      ),
    )
    expect(await situacao()).toHaveAccessibleName(
      'Situação de OK Computer: Sem situação',
    )
    expect(await banco.escutas.count()).toBe(0)
  })

  it('troca o retrato guardado pelo que o MusicBrainz diz agora', async () => {
    await banco.biblioteca.put(
      itemDe(
        { ...RETRATO_OK_COMPUTER, titulo: 'Ok Computer (antigo)' },
        { situacao: 'quero-ouvir' },
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}/discografia`)

    await waitFor(async () =>
      // O registro de antes da F1-9b também ganha a data (decisão 0025).
      expect((await item())?.retrato).toEqual({
        ...RETRATO_OK_COMPUTER,
        data: '1997-05-21',
      }),
    )
  })
})

describe('cabeçalho do artista: sua média e Quero ouvir (F1-7)', () => {
  const media = () => screen.findByRole('group', { name: 'Sua média' })
  const queroOuvir = () =>
    screen.findByRole('button', { name: 'Quero conhecer este artista' })

  it('sem nenhuma nota, a média não aparece', async () => {
    abrirApp(`/artista/${RADIOHEAD}`)

    await queroOuvir()
    expect(screen.queryByRole('group', { name: 'Sua média' })).toBeNull()
  })

  it('a média é a de Sua nota nos discos do artista', async () => {
    await banco.biblioteca.bulkPut([
      itemDe(RETRATO_OK_COMPUTER, { nota: 4 }),
      itemDe(
        {
          albumId: KID_A,
          titulo: 'Kid A',
          artista: 'Radiohead',
          artistaId: RADIOHEAD,
          ano: 2000,
        },
        { nota: 2.5, situacao: 'abandonado' },
      ),
    ])
    abrirApp(`/artista/${RADIOHEAD}`)

    await waitFor(async () => expect(await media()).toHaveTextContent('3,3'))
    expect(await media()).toHaveTextContent('2 discos com nota')
  })

  it('um disco de vários artistas conta na média de quem o tem na discografia (0057)', async () => {
    await banco.biblioteca.bulkPut([
      itemDe(RETRATO_OK_COMPUTER, { nota: 4 }),
      // A nota dada na página do disco fica no nome do primeiro do crédito.
      itemDe(
        {
          ...RETRATO_OK_COMPUTER,
          albumId: KID_A,
          artista: 'Outro & Radiohead',
          artistaId: 'outro',
        },
        { nota: 2 },
      ),
      // De outro artista, fora da discografia: não conta.
      itemDe(
        { ...RETRATO_OK_COMPUTER, albumId: 'de-outro', artistaId: 'outro' },
        { nota: 1 },
      ),
    ])
    abrirApp(`/artista/${RADIOHEAD}`)

    await waitFor(async () => expect(await media()).toHaveTextContent('3,0'))
    expect(await media()).toHaveTextContent('2 discos com nota')
  })

  it('com disco ouvido e avaliado, compara com a crítica e o público dos mesmos discos', async () => {
    const pedidos: string[] = []
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        const consulta = new URL(request.url).searchParams.get('query') ?? ''
        if (!consulta.includes('P444'))
          return HttpResponse.json({ results: { bindings: [] } })
        pedidos.push(consulta.includes(OK_COMPUTER) ? OK_COMPUTER : 'outro')
        return HttpResponse.json({
          results: {
            bindings: [{ tipo: { value: 'nota' }, nota: { value: '80%' } }],
          },
        })
      }),
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        HttpResponse.json({ rating: { value: 4.6, 'votes-count': 12 } }),
      ),
    )
    // Kid A tem nota, mas nenhuma escuta: conta só em Você.
    await banco.biblioteca.bulkPut([
      itemDe(RETRATO_OK_COMPUTER, { nota: 5 }),
      itemDe(
        { ...RETRATO_OK_COMPUTER, albumId: KID_A, titulo: 'Kid A' },
        {
          nota: 3,
        },
      ),
    ])
    await banco.escutas.add({
      id: 'e1',
      albumId: OK_COMPUTER,
      data: '2026-12-10',
      nota: 5,
      retrato: RETRATO_OK_COMPUTER,
      criadoEm: '2026-12-10T10:00:00.000Z',
      alteradoEm: '2026-12-10T10:00:00.000Z',
    })
    abrirApp(`/artista/${RADIOHEAD}`)

    const lista = await screen.findByRole('list', {
      name: 'Sua média, a da crítica e a do público',
    })
    await waitFor(() =>
      expect(
        within(lista)
          .getAllByRole('listitem')
          .map((li) => li.textContent),
      ).toEqual([
        'Você2 discos4,0 de 5 estrelas',
        'Crítica1 disco4,0 de 5 estrelas',
        'Público1 disco4,6 de 5 estrelas',
      ]),
    )
    expect(pedidos).toEqual([OK_COMPUTER])
  })

  it('a descrição vem em português; a do MusicBrainz, em inglês, não aparece', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) =>
        HttpResponse.json({
          results: {
            bindings: new URL(request.url).searchParams
              .get('query')
              ?.includes('schema:description')
              ? [{ descricao: { value: 'banda britânica de rock' } }]
              : [],
          },
        }),
      ),
    )
    abrirApp(`/artista/${RADIOHEAD}`)
    expect(
      await screen.findByText('Banda britânica de rock'),
    ).toBeInTheDocument()
  })

  it('Quero ouvir marca o artista no banco e desmarca no segundo toque', async () => {
    const usuario = abrirApp(`/artista/${RADIOHEAD}`)
    await titulo()

    await usuario.click(await queroOuvir())

    await waitFor(async () =>
      expect(await queroOuvir()).toHaveAttribute('aria-pressed', 'true'),
    )
    expect(await banco.artistasQueroOuvir.get(RADIOHEAD)).toMatchObject({
      retrato: 'Radiohead',
    })

    await usuario.click(await queroOuvir())
    await waitFor(async () =>
      expect(await queroOuvir()).toHaveAttribute('aria-pressed', 'false'),
    )
    expect(await banco.artistasQueroOuvir.count()).toBe(0)
  })
})
