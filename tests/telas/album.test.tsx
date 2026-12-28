import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { criarApple } from '../../src/api/apple'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarIndice } from '../../src/api/indice'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import { guardarIntencao, type Intencao } from '../../src/conta/intencao'
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { criarRoteador } from '../../src/rotas'
import albumOkComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import buscaAlbuns from '../fixtures/musicbrainz/busca-album-ok-computer.json'
import buscaArtistas from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import faixasDe1997 from '../fixtures/musicbrainz/faixas-ok-computer.json'
import faixasDe2016 from '../fixtures/musicbrainz/faixas-ok-computer-digital-2016.json'
import faixasOknotok from '../fixtures/musicbrainz/faixas-ok-computer-oknotok.json'
import notaDoPublico from '../fixtures/musicbrainz/nota-do-publico-ok-computer.json'
import artigosOkComputer from '../fixtures/wikidata/artigos-ok-computer.json'
import avaliacoesOkComputer from '../fixtures/wikidata/avaliacoes-ok-computer.json'
import estudoOkComputer from '../fixtures/wikipedia/estudo-ok-computer.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ConversaFalsa } from '../dados/conversaFalsa'
import type { ResenhaPublica } from '../../src/conta/comunidade'
import { ANA, contaFalsa } from './contaFalsa'
import { irPara, rotaAtual } from '../endereco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const endereco = (caminho: string) => new URL(caminho, location.href).href

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  // Quem já usa o Spotify: o botão vai direto a ele (decisão 0086).
  localStorage.setItem('discoteca-ouvir', 'Spotify')
  cache = new Cache('teste-artista-e-album')
  banco = new BancoDoUsuario(`teste-album-usuario-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get(endereco('/indice-de-teste.json'), () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/artist', () =>
      HttpResponse.json(buscaArtistas),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', () =>
      HttpResponse.json(buscaAlbuns),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group/:id', ({ params }) =>
      params.id === OK_COMPUTER
        ? HttpResponse.json(albumOkComputer)
        : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
    http.get('https://musicbrainz.org/ws/2/release', () =>
      HttpResponse.json(edicoesOkComputer),
    ),
    // As gravadas; a edição sem resposta gravada não tem faixas.
    http.get('https://musicbrainz.org/ws/2/release/:id', ({ params }) =>
      HttpResponse.json(
        [faixasDe1997, faixasDe2016, faixasOknotok].find(
          (edicao) => edicao.id === params.id,
        ) ?? { id: params.id, title: 'OK Computer', media: [] },
      ),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    // Só o Radiohead existe; outro MBID responde 404, como o MusicBrainz.
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', ({ params }) =>
      params.mbid === RADIOHEAD
        ? HttpResponse.json(artistaRadiohead)
        : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
  )
})
afterEach(async () => {
  localStorage.removeItem('discoteca-ouvir')
  await cache.apagarTudo()
  await banco.delete()
})

function abrirApp(hash: string, conta?: ServicoDeConta) {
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
        apple: criarApple(cliente, cache),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
      conta={conta}
    />,
  )
  return userEvent.setup()
}

describe('página do álbum', () => {
  it('/album/<release group> mostra o nome, o ano e o atalho para o artista (14)', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
    expect(screen.getByText('1997')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Radiohead' })).toHaveAttribute(
      'href',
      `/artista/${RADIOHEAD}`,
    )
    await waitFor(() => expect(document.title).toBe('OK Computer · Discoteca'))
  })

  it('o atalho leva à página do artista', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await screen.findByRole('link', { name: 'Radiohead' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Radiohead' }),
    ).toBeInTheDocument()
  })

  it('chega pela busca', async () => {
    const usuario = abrirApp('/')
    const campo = screen.getByRole('combobox', {
      name: 'Buscar artistas, álbuns e músicas',
    })
    await usuario.type(campo, 'ok computer')
    await usuario.click(
      await screen.findByRole('option', { name: /^OK Computer, Disco • 1997/ }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
  })

  it('álbum que o MusicBrainz não conhece: álbum não encontrado', async () => {
    abrirApp('/album/nao-existe')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Álbum não encontrado',
      }),
    ).toBeInTheDocument()
  })

  it('um link cortado também não foi encontrado, sem Tentar de novo', async () => {
    // Num id sem a forma de um id, o MusicBrainz responde 400.
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        HttpResponse.json({ error: 'Invalid mbid.' }, { status: 400 }),
      ),
    )
    abrirApp('/album/b1392450-e666-3926')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Álbum não encontrado',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
  })

  it('com o MusicBrainz fora, mostra o aviso com Tentar de novo', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/release-group/:id',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )
    abrirApp(`/album/${OK_COMPUTER}`)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.',
    )
  })

  it('com o MusicBrainz fora, um disco já registrado mantém o nome e o Voltar', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/release-group/:id',
        () => new HttpResponse(null, { status: 503 }),
      ),
      http.get(
        'https://musicbrainz.org/ws/2/release',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )
    await registro.registrarEscuta(RETRATO, { data: '2026-01-10' })
    abrirApp(`/album/${OK_COMPUTER}`)

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar para Radiohead' }),
    ).toBeInTheDocument()
  })
})

const ORIGINAL = '1834eae1-741b-3c03-9ca5-0df3decb43ea'
const OKNOTOK = 'd7881c68-914a-4da3-8a7d-be89f0201307'
const LINK_2016 = 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE'
const LINK_OKNOTOK = 'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ'
const COLADO = 'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC'

/** O seletor, depois que as edições chegam: antes, ele só guarda o lugar. */
const seletor = async () => {
  const campo = await screen.findByRole<HTMLSelectElement>('combobox', {
    name: 'Edição exibida',
  })
  await waitFor(() => expect(campo).toBeEnabled())
  return campo
}
const escolhida = async () => (await seletor()).selectedOptions[0].textContent
const botao = () =>
  screen.findByRole('link', { name: 'Escutar no Spotify: OK Computer' })
const esperarLink = (url: string) =>
  waitFor(async () => expect(await botao()).toHaveAttribute('href', url))
// O botão lê o banco à parte e pode chegar depois do Escutar.
// No computador, corrigir o link fica no menu "···" (decisão 0096).
const maisOpcoes = () =>
  screen.findByRole('button', { name: 'Mais opções de OK Computer' })
const corrigir = async (usuario: ReturnType<typeof abrirApp>) => {
  await usuario.click(await maisOpcoes())
  await usuario.click(
    screen.getByRole('menuitem', { name: 'Corrigir o link do Spotify' }),
  )
}
const preferida = async () =>
  (await banco.biblioteca.get(OK_COMPUTER))?.edicaoPreferida

describe('cabeçalho do álbum (história 33)', () => {
  it('mostra a capa, a data original, o tipo e as faixas da edição original', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    await seletor()

    expect(
      screen.getByRole('img', { name: 'Capa de OK Computer' }),
    ).toBeInTheDocument()
    // O álbum e as edições são dois pedidos: o texto pode chegar depois.
    await waitFor(() =>
      expect(
        screen.getByRole('region', { name: 'OK Computer' }),
      ).toHaveTextContent(
        'Álbum de estúdio · lançado em 21 mai 1997 · 12 faixas',
      ),
    )
  })

  it('quem entra direto não vê outro destino no Voltar enquanto carrega', async () => {
    let liberar = () => {}
    const liberado = new Promise<void>((resolver) => {
      liberar = resolver
    })
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group/:id', async () => {
        await liberado
        return HttpResponse.json(albumOkComputer)
      }),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    await screen.findByRole('heading', { name: 'Carregando…' })
    expect(screen.queryByRole('link', { name: /^Voltar/ })).toBeNull()
    liberar()
    expect(
      await screen.findByRole('link', { name: 'Voltar para Radiohead' }),
    ).toBeInTheDocument()
  })

  it('um disco já conhecido abre sem esperar o MusicBrainz (0055)', async () => {
    await banco.jornadas.put({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      inicio: '2026-12-01',
      discos: [
        {
          id: OK_COMPUTER,
          titulo: 'OK Computer',
          data: '1997-05-21',
          tipo: 'estudio',
        },
      ],
      criadoEm: '2026-12-01T10:00:00.000Z',
      alteradoEm: '2026-12-01T10:00:00.000Z',
    })
    // O disco nunca responde; as edições e as faixas, sim.
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/release-group/:id',
        () => new Promise<never>(() => {}),
      ),
    )
    abrirApp(`/album/${OK_COMPUTER}`)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('slider', { name: 'Sua nota' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Paranoid Android')).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'OK Computer' }),
    ).toHaveTextContent('Álbum de estúdio · lançado em 21 mai 1997 · 12 faixas')
  })

  it('quem entra direto volta ao artista, a tela de cima', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('link', { name: 'Voltar para Radiohead' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Radiohead' }),
    ).toBeInTheDocument()
  })
})

describe('edição e Escutar no Spotify (histórias 34 a 36)', () => {
  it('abre na original, com o link do mesmo disco em digital e sem aviso', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)

    expect(await escolhida()).toBe('Original')
    expect((await seletor()).options).toHaveLength(13)
    await esperarLink(LINK_2016)
    expect(screen.queryByText(/^O link abre/)).toBeNull()
  })

  it('o seletor agrupa as edições e diz quais não têm link, pela regra do botão', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const campo = await seletor()
    expect(
      within(campo)
        .getAllByRole('group')
        .map((g) => g.getAttribute('label')),
    ).toEqual(['Originais', 'Reedições', 'Edições especiais'])
    expect(
      within(campo).getByRole('group', { name: 'Originais' }),
    ).toContainElement(within(campo).getByRole('option', { name: 'Original' }))

    // Sem link no MusicBrainz; a original abre a do mesmo disco em digital.
    const miniDisc = 'Original (MiniDisc, 1997)'
    const semLink = `${miniDisc} · sem link`
    await usuario.selectOptions(campo, semLink)
    await usuario.click(
      await screen.findByRole('button', { name: 'Colar o link do Spotify' }),
    )
    await usuario.type(
      await screen.findByRole('textbox', { name: 'Link do álbum no Spotify' }),
      `${COLADO}{Enter}`,
    )
    await waitFor(async () => expect(await escolhida()).toBe(miniDisc))
    // O painel do celular abriu sozinho, e guardar o link não o fecha.
    expect(
      screen.getByRole('button', { name: 'Edição e link do Spotify' }),
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('trocar a edição troca as faixas e o link, e a escolha vale na próxima visita', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.selectOptions(
      await seletor(),
      'Edição especial (digital, 2017), 23 faixas',
    )

    await esperarLink(LINK_OKNOTOK)
    expect(screen.getByText('23 faixas')).toBeInTheDocument()
    expect(await preferida()).toBe(OKNOTOK)
    // A data continua a do disco original.
    expect(screen.getByText(/lançado em 21 mai 1997/)).toBeInTheDocument()
  })

  it('com uma edição preferida, abre nela; escolher a original tira a escolha', async () => {
    await registro.preferirEdicao(
      {
        albumId: OK_COMPUTER,
        titulo: 'OK Computer',
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: 1997,
      },
      OKNOTOK,
    )
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await waitFor(async () =>
      expect(await escolhida()).toBe(
        'Edição especial (digital, 2017), 23 faixas',
      ),
    )
    await usuario.selectOptions(await seletor(), 'Original')

    await esperarLink(LINK_2016)
    expect(await preferida()).toBeUndefined()
  })

  it('?edicao= abre a edição do endereço sem guardar a escolha', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}?edicao=${OKNOTOK}`)
    await esperarLink(LINK_OKNOTOK)
    expect(await preferida()).toBeUndefined()

    // Trocar no seletor vence o endereço.
    await usuario.selectOptions(await seletor(), 'Original')
    await esperarLink(LINK_2016)
    expect(rotaAtual()).toBe(`/album/${OK_COMPUTER}`)
  })

  it('com o MusicBrainz sem as edições, o cabeçalho continua e dá para buscar de novo', async () => {
    let fora = true
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', () =>
        fora
          ? new HttpResponse(null, { status: 503 })
          : HttpResponse.json(edicoesOkComputer),
      ),
    )
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const deNovo = await screen.findByRole('button', {
      name: /^Buscar de novo onde escutar/,
    })
    expect(
      screen.getByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
    fora = false
    await usuario.click(deNovo)
    await esperarLink(LINK_2016)
  })
})

describe('colar o link do Spotify (histórias 36 e 37)', () => {
  const campo = () =>
    screen.findByRole('textbox', { name: 'Link do álbum no Spotify' })

  it('o link colado vence o do MusicBrainz; Desfazer volta', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await esperarLink(LINK_2016)
    await corrigir(usuario)
    expect(await campo()).toHaveFocus()
    await usuario.type(await campo(), `${COLADO}?si=abc{Enter}`)

    await esperarLink(COLADO)
    expect(screen.queryByRole('textbox', { name: /Spotify/ })).toBeNull()
    expect(
      await screen.findByText(/Link do Spotify colado por você/),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /^Desfazer/ }))
    await esperarLink(LINK_2016)
  })

  it('se o navegador recusa guardar o link, o erro é em português', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await corrigir(usuario)
    vi.spyOn(banco.linksSpotify, 'add').mockRejectedValue(
      new Error('QuotaExceededError: storage is full'),
    )
    await usuario.type(await campo(), `${COLADO}{Enter}`)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para guardar o link. Tente de novo.',
    )
  })

  it('um link que não é de álbum é recusado com a mensagem, sem fechar o campo', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await esperarLink(LINK_2016)
    await corrigir(usuario)
    await usuario.type(await campo(), 'ok computer{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cole o link de um álbum do Spotify',
    )
    expect(await campo()).toHaveAttribute('aria-invalid', 'true')
    expect(await campo()).toHaveValue('ok computer')
    expect(await banco.linksSpotify.count()).toBe(0)
  })

  it('tirar o link colado volta ao do MusicBrainz', async () => {
    await registro.colarLink(
      { albumId: OK_COMPUTER, edicaoId: ORIGINAL, equivalentes: [ORIGINAL] },
      COLADO,
    )
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await esperarLink(COLADO)
    await usuario.click(
      await screen.findByRole('button', { name: 'Remover o link colado' }),
    )
    await esperarLink(LINK_2016)
  })

  it('uma edição sem link diz isso e oferece colar um, só para ela', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.selectOptions(
      await seletor(),
      'Original (MiniDisc, 1997) · sem link',
    )
    expect(
      await screen.findByText('Esta edição não tem link para escutar.'),
    ).toBeInTheDocument()
    await usuario.click(
      await screen.findByRole('button', { name: 'Colar o link do Spotify' }),
    )
    await usuario.type(await campo(), `${COLADO}{Enter}`)
    await esperarLink(COLADO)

    await usuario.selectOptions(await seletor(), 'Original')
    await esperarLink(LINK_2016)
  })

  it('trocar de edição fecha o campo, deixa o foco no seletor e não o reabre', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await esperarLink(LINK_2016)
    await corrigir(usuario)
    await campo()
    const edicoes = await seletor()
    await usuario.selectOptions(edicoes, 'Original (MiniDisc, 1997) · sem link')
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: /Spotify/ })).toBeNull(),
    )
    expect(await seletor()).toHaveFocus()
    await usuario.selectOptions(await seletor(), 'Original')
    await esperarLink(LINK_2016)
    expect(screen.queryByRole('textbox', { name: /Spotify/ })).toBeNull()
  })

  it('Esc fecha o campo e devolve o foco ao botão', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await esperarLink(LINK_2016)
    await corrigir(usuario)
    await usuario.type(await campo(), 'x{Escape}')

    expect(screen.queryByRole('textbox', { name: /Spotify/ })).toBeNull()
    expect(await maisOpcoes()).toHaveFocus()
  })
})

describe('Sua jornada no álbum', () => {
  const comecar = () =>
    registro.comecarJornada({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      discos: discosDaDiscografia(gruposDaRadiohead),
    })

  const coluna = (name: string) => screen.findByRole('complementary', { name })

  it('num disco que não é o da vez, mostra o da vez', async () => {
    await comecar()
    abrirApp(`/album/${OK_COMPUTER}`)
    const dentro = await coluna('Próximo da jornada')
    expect(dentro).toHaveTextContent('1993 · Disco 1 de 9')
    expect(
      within(dentro).getByRole('link', { name: 'Pablo Honey' }),
    ).toHaveAttribute('href', expect.stringMatching(/^\/album\//))
    // O Spotify fica ao lado da edição (decisão 0024).
    expect(within(dentro).queryByRole('link', { name: /Spotify/ })).toBeNull()
  })

  const ouvirOutros = (quantos: number) =>
    registro.registrarConhecidos(
      discosDaDiscografia(gruposDaRadiohead)
        .filter((d) => d.tipo === 'estudio' && d.id !== OK_COMPUTER)
        .slice(0, quantos)
        .map((d) => ({
          retrato: {
            albumId: d.id,
            titulo: d.titulo,
            artista: 'Radiohead',
            artistaId: RADIOHEAD,
            ano: null,
          },
        })),
    )

  it('na vez deste disco, mostra o que vem depois', async () => {
    await comecar()
    await ouvirOutros(2)
    abrirApp(`/album/${OK_COMPUTER}`)
    expect(await coluna('Depois deste')).toHaveTextContent(
      'Kid A2000 · Disco 4 de 9',
    )
  })

  it('no último disco, leva à jornada', async () => {
    await comecar()
    await ouvirOutros(8)
    abrirApp(`/album/${OK_COMPUTER}`)
    expect(
      within(await coluna('Sua jornada')).getByRole('link', {
        name: 'O último que falta',
      }),
    ).toHaveAttribute('href', `/artista/${RADIOHEAD}/jornada`)
  })

  it('sem jornada, não há a coluna', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    await botao()
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})

it('de um álbum para outro, o campo de colar não fica aberto', async () => {
  const usuario = abrirApp(`/album/${OK_COMPUTER}`)
  await esperarLink(LINK_2016)
  await corrigir(usuario)
  await screen.findByRole('textbox', { name: 'Link do álbum no Spotify' })
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/release-group/outro', () =>
      HttpResponse.json({ ...albumOkComputer, id: 'outro', title: 'Outro' }),
    ),
  )
  irPara('/album/outro')
  await screen.findByRole('heading', { level: 1, name: 'Outro' })
  expect(
    screen.queryByRole('textbox', { name: 'Link do álbum no Spotify' }),
  ).toBeNull()
})

const RETRATO = {
  albumId: OK_COMPUTER,
  titulo: 'OK Computer',
  artista: 'Radiohead',
  artistaId: RADIOHEAD,
  ano: 1997,
}
const regiao = (name: string) => screen.findByRole('region', { name })
const guardado = () => banco.biblioteca.get(OK_COMPUTER)

describe('situação e ♥ do álbum (história 42)', () => {
  const situacao = (atual = 'Marcar situação de OK Computer') =>
    screen.findByRole('button', { name: atual })

  it('o menu da faixa guarda a situação, e Sem situação a tira', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await situacao())
    await usuario.click(screen.getByRole('menuitemradio', { name: 'Ouvindo' }))
    const ouvindo = await situacao('Situação de OK Computer: Ouvindo')
    expect((await guardado())?.situacao).toBe('ouvindo')

    await usuario.click(ouvindo)
    await usuario.click(
      screen.getByRole('menuitemradio', { name: 'Sem situação' }),
    )
    await waitFor(async () => expect(await guardado()).toBeUndefined())
  })

  it('Ouvido pela primeira vez abre o registro, e nada muda se a pessoa cancela', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await situacao())
    await usuario.click(screen.getByRole('menuitem', { name: /^Ouvido/ }))
    const dialogo = await screen.findByRole('dialog', {
      name: 'Registrar escuta',
    })
    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    expect(await situacao()).toBeInTheDocument()
    expect(await banco.escutas.count()).toBe(0)
  })

  it('num disco Ouvido, o menu diz de onde vem', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-01-10' })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await situacao('Situação de OK Computer: Ouvido'))
    expect(screen.queryByRole('menuitemradio')).toBeNull()
    expect(screen.getByText(/Ouvido vem das suas escutas/)).toBeInTheDocument()
  })

  it('no celular, a edição e o link abrem pelo "···"', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await esperarLink(LINK_2016)
    const mais = screen.getByRole('button', {
      name: 'Edição e link do Spotify',
    })
    expect(mais).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(mais)
    expect(mais).toHaveAttribute('aria-expanded', 'true')
  })

  it('o ♥ do cabeçalho guarda o álbum, com Desfazer', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const coracao = await screen.findByRole('button', {
      name: 'Favoritar o álbum OK Computer',
    })
    await usuario.click(coracao)
    await waitFor(() => expect(coracao).toHaveAttribute('aria-pressed', 'true'))
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await waitFor(() =>
      expect(coracao).toHaveAttribute('aria-pressed', 'false'),
    )
  })
})

describe('Sua escuta no álbum (histórias 42 a 50)', () => {
  const estrelas = () => screen.findByRole('slider', { name: 'Sua nota' })
  const tocar = async (usuario: ReturnType<typeof abrirApp>, nota: number) =>
    usuario.click(
      (await estrelas()).querySelector<HTMLElement>(`[data-valor="${nota}"]`)!,
    )

  it('Sua nota salva no toque, sem marcar o disco como ouvido', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await tocar(usuario, 4.5)
    expect(
      await screen.findByText('Sua nota de OK Computer: 4,5.'),
    ).toBeInTheDocument()
    expect((await guardado())?.nota).toBe(4.5)
    expect(await banco.escutas.count()).toBe(0)
  })

  it('no teclado, o Desfazer volta todos os passos seguidos', async () => {
    await registro.darNota(RETRATO, 3)
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await waitFor(async () =>
      expect(await estrelas()).toHaveAttribute('aria-valuenow', '3'),
    )
    ;(await estrelas()).focus()
    await usuario.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    await waitFor(async () => expect((await guardado())?.nota).toBe(4.5))
    await screen.findByText('Sua nota de OK Computer: 4,5.')
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(async () => expect((await guardado())?.nota).toBe(3))
    await waitFor(async () =>
      expect(await estrelas()).toHaveAttribute('aria-valuenow', '3'),
    )
  })

  it('Marcar situação, na faixa, guarda a situação e registra a escuta', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Marcar situação de OK Computer',
      }),
    )
    await usuario.click(
      screen.getByRole('menuitemradio', { name: 'Quero ouvir' }),
    )
    const marcado = await screen.findByRole('button', {
      name: 'Situação de OK Computer: Quero ouvir',
    })
    expect((await guardado())?.situacao).toBe('quero-ouvir')

    await usuario.click(marcado)
    await usuario.click(screen.getByRole('menuitem', { name: /^Ouvido/ }))
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    // Como pelo registro de baixo: a primeira escuta abre a crítica.
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Crítica' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    )
    expect(await banco.escutas.count()).toBe(1)
  })

  it('Tirar nota só aparece com nota, salva e deixa o foco nas estrelas', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await estrelas()
    expect(
      screen.queryByRole('button', { name: 'Tirar nota' }),
    ).not.toBeInTheDocument()
    await tocar(usuario, 0.5)
    await waitFor(async () => expect((await guardado())?.nota).toBe(0.5))
    await usuario.click(screen.getByRole('button', { name: 'Tirar nota' }))
    await waitFor(async () => expect(await guardado()).toBeUndefined())
    expect(await estrelas()).toHaveFocus()
  })

  it('registrar uma escuta aqui conta na jornada do artista', async () => {
    await registro.comecarJornada({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      discos: discosDaDiscografia(gruposDaRadiohead),
    })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    expect(await screen.findByText(/^Nenhuma escuta ainda/)).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    // A vez é do próximo disco da jornada, e a crítica espera (decisão 0051).
    const proximo = await screen.findByRole('region', {
      name: 'Agora vem Pablo Honey',
    })
    expect(proximo).toHaveTextContent('OK Computer ouvido.')
    expect(proximo).toHaveTextContent('1993 · Disco 1 de 9')
    await waitFor(() =>
      expect(
        within(proximo).getByRole('heading', { name: 'Agora vem Pablo Honey' }),
      ).toHaveFocus(),
    )
    expect(
      within(proximo).getByRole('link', { name: 'Abrir disco' }),
    ).toHaveAttribute('href', expect.stringMatching(/^\/album\//))
    expect(screen.getByRole('tab', { name: 'Sua escuta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    // Cancelar outro diálogo devolve o foco a quem o abriu, não ao bloco.
    const reescuta = screen.getByRole('button', { name: 'Registrar reescuta' })
    await usuario.click(reescuta)
    await usuario.click(await screen.findByRole('button', { name: 'Fechar' }))
    expect(proximo).toBeInTheDocument()
    expect(
      within(proximo).getByRole('heading', { name: 'Agora vem Pablo Honey' }),
    ).not.toHaveFocus()
    await usuario.click(
      within(proximo).getByRole('button', { name: 'Ver a crítica' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Crítica' })).toHaveFocus(),
    )
  })

  it('a escuta do último disco diz que a jornada está completa', async () => {
    const discos = discosDaDiscografia(gruposDaRadiohead)
    await registro.comecarJornada({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      discos,
    })
    await registro.registrarConhecidos(
      discos
        .filter((d) => d.tipo === 'estudio' && d.id !== OK_COMPUTER)
        .map((d) => ({
          retrato: { ...RETRATO, albumId: d.id, titulo: d.titulo },
        })),
    )
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    const fim = await screen.findByRole('region', { name: 'Jornada completa' })
    expect(
      within(fim).getByRole('link', { name: 'Ver a jornada completa' }),
    ).toHaveAttribute('href', `/artista/${RADIOHEAD}/jornada`)
  })

  it('fora do modo da jornada, a primeira escuta abre a crítica', async () => {
    await registro.comecarJornada({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      discos: discosDaDiscografia(gruposDaRadiohead).filter(
        (d) => d.id !== OK_COMPUTER,
      ),
    })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Crítica' })).toHaveFocus(),
    )
    expect(screen.queryByText(/^Agora vem/)).not.toBeInTheDocument()
  })

  it('uma reescuta não pode perder a data', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-01-10' })
    await registro.registrarEscuta(RETRATO, { data: '2026-02-10' })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const historico = await regiao('Suas escutas')
    const [reescuta, primeira] = await within(historico).findAllByRole(
      'button',
      { name: /^Editar a escuta/ },
    )
    await usuario.click(reescuta)
    await screen.findByRole('dialog')
    expect(
      screen.queryByRole('checkbox', { name: /^Já conhecia/ }),
    ).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Fechar' }))
    await usuario.click(primeira)
    expect(
      await screen.findByRole('checkbox', { name: /^Já conhecia/ }),
    ).toBeInTheDocument()
  })

  it('um disco já conhecido fica ouvido sem data, e editar dá o dia', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('checkbox', {
        name: 'Já conhecia, não sei o dia',
      }),
    )
    expect(screen.getByText('Dia não marcado')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Salvar escuta' }))
    const historico = await regiao('Suas escutas')
    await waitFor(() => expect(historico).toHaveTextContent('Sem data'))
    expect(historico).toHaveTextContent('Já conhecia')
    expect((await banco.escutas.toArray())[0]).not.toHaveProperty('data')

    await usuario.click(
      within(historico).getByRole('button', {
        name: 'Editar a escuta sem data',
      }),
    )
    await usuario.click(
      await screen.findByRole('checkbox', {
        name: 'Já conhecia, não sei o dia',
      }),
    )
    await usuario.click(
      screen.getByRole('button', { name: 'Salvar alterações' }),
    )
    await waitFor(() => expect(historico).toHaveTextContent('Primeira escuta'))
  })

  it('até a primeira reescuta há uma nota só: o histórico não a repete, e o diálogo a traz', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-03-02', nota: 4.5 })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const historico = await regiao('Suas escutas')
    await waitFor(() => expect(historico).toHaveTextContent('2 mar 2026'))
    expect(historico).not.toHaveTextContent('4,5')
    expect(
      screen.queryByText('Sua opinião de agora', { exact: false }),
    ).not.toBeInTheDocument()

    await usuario.click(
      within(historico).getByRole('button', {
        name: 'Editar a escuta de 2 mar 2026',
      }),
    )
    const dialogo = await screen.findByRole('dialog', { name: 'Editar escuta' })
    await usuario.click(
      within(dialogo).getByRole('slider', { name: 'Sua nota' }),
    )
    await usuario.keyboard('{End}{ArrowLeft}')
    expect(
      within(dialogo).getByRole('slider', { name: 'Sua nota' }),
    ).toHaveAttribute('aria-valuetext', '4,5 de 5 estrelas')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Fechar' }))

    // Na reescuta, a nota é a do dia: começa vazia.
    await usuario.click(
      screen.getByRole('button', { name: 'Registrar reescuta' }),
    )
    const reescuta = await screen.findByRole('dialog', {
      name: 'Registrar reescuta',
    })
    expect(
      within(reescuta).getByRole('slider', { name: 'Nota desta escuta' }),
    ).toHaveAttribute('aria-valuetext', 'Sem nota')
    await usuario.click(
      within(reescuta).getByRole('button', { name: 'Salvar escuta' }),
    )
    await waitFor(() => expect(historico).toHaveTextContent('4,5'))
    expect(
      screen.getByText('Sua opinião de agora', { exact: false }),
    ).toBeInTheDocument()
  })

  it('o histórico mostra a mais recente primeiro, com a nota e a resenha de cada dia', async () => {
    await registro.registrarEscuta(RETRATO, {
      data: '2026-03-02',
      nota: 4.5,
      resenha: 'Cresceu muito.',
    })
    await registro.registrarEscuta(RETRATO, { data: '2025-11-20' })
    abrirApp(`/album/${OK_COMPUTER}`)
    const historico = await regiao('Suas escutas')
    await waitFor(() =>
      expect(within(historico).getAllByRole('listitem')).toHaveLength(2),
    )
    expect(historico).toHaveTextContent('2 no total')
    const [nova, primeira] = within(historico).getAllByRole('listitem')
    expect(nova).toHaveTextContent('2 mar 2026')
    expect(nova).toHaveTextContent('Reescuta')
    expect(nova).toHaveTextContent('4,5')
    expect(nova).toHaveTextContent('Cresceu muito.')
    expect(primeira).toHaveTextContent('20 nov 2025')
    expect(primeira).toHaveTextContent('Primeira escuta')
    expect(primeira).toHaveTextContent('Sem nota')
  })

  it('Editar abre a escuta da linha; excluir leva o foco ao título do histórico', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-03-02' })
    await registro.registrarEscuta(RETRATO, {
      data: '2025-11-20',
      resenha: 'A primeira.',
    })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Editar a escuta de 20 nov 2025',
      }),
    )
    const dialogo = await screen.findByRole('dialog', { name: 'Editar escuta' })
    expect(within(dialogo).getByRole('textbox')).toHaveValue('A primeira.')
    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Excluir escuta' }),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Suas escutas' }),
      ).toHaveFocus(),
    )
    expect(
      (await banco.escutas.toArray()).map((escuta) => escuta.data),
    ).toEqual(['2026-03-02'])
  })
})

describe('jornada lateral', () => {
  const comecar = (discos = discosDaDiscografia(gruposDaRadiohead)) =>
    registro.comecarJornada({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'essencial',
      discos,
    })
  const lateral = () =>
    screen.findByRole('navigation', { name: 'Jornada de Radiohead' })
  const atuais = (nav: HTMLElement) =>
    nav.querySelectorAll('[aria-current="page"]')

  it('lista os discos do modo em ordem, com este destacado e o estado de cada um', async () => {
    await comecar()
    const [pabloHoney, theBends] = discosDaDiscografia(gruposDaRadiohead)
      .filter((d) => d.tipo === 'estudio')
      .map((d) => ({ ...RETRATO, albumId: d.id, titulo: d.titulo }))
    await registro.registrarEscuta(pabloHoney, { data: '2026-01-10', nota: 3 })
    await registro.definirSituacao(theBends, 'abandonado')
    abrirApp(`/album/${OK_COMPUTER}`)

    const nav = await lateral()
    const links = within(nav).getAllByRole('link')
    expect(links).toHaveLength(9)
    expect(links[0]).toHaveTextContent(/1993\s*Pablo Honey/)
    await waitFor(() => expect(links[0]).toHaveTextContent('Ouvido, nota 3'))
    expect(links[1]).toHaveTextContent('Abandonado')
    expect(links[1]).toHaveAttribute('href', `/album/${theBends.albumId}`)
    expect(atuais(nav)).toHaveLength(1)
    expect(links[2]).toHaveAttribute('aria-current', 'page')
    expect(links[2]).toHaveTextContent('Você está aqui')
    // Os números da jornada já estão na faixa, em Sua jornada.
    expect(nav).not.toHaveTextContent('9 discos')
  })

  it('num disco fora do modo, a lista não tem destaque', async () => {
    await comecar(
      discosDaDiscografia(gruposDaRadiohead).filter(
        (d) => d.id !== OK_COMPUTER,
      ),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    const nav = await lateral()
    expect(within(nav).getAllByRole('link')).toHaveLength(8)
    expect(atuais(nav)).toHaveLength(0)
  })

  it('Pular a jornada leva o foco ao conteúdo do disco', async () => {
    await comecar()
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      within(await lateral()).getByRole('button', { name: 'Pular a jornada' }),
    )
    expect(screen.getByRole('tab', { name: 'Sua escuta' })).toHaveFocus()
  })

  it('sem jornada, não há a lista', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    await screen.findByRole('region', { name: 'Suas escutas' })
    expect(screen.queryByRole('navigation', { name: /^Jornada de/ })).toBeNull()
  })
})

describe('jornada num disco de vários artistas (decisão 0056)', () => {
  const OUTRO = 'outro'
  const nav = (nome: string) =>
    screen.findByRole('navigation', { name: `Jornada de ${nome}` })
  const comecar = (artistaId: string, nome: string, comODisco = true) =>
    registro.comecarJornada({
      artistaId,
      nome,
      modo: 'essencial',
      discos: discosDaDiscografia(gruposDaRadiohead).filter(
        (d) => comODisco || d.id !== OK_COMPUTER,
      ),
    })

  beforeEach(() => {
    const [credito] = albumOkComputer['artist-credit']
    servidor.use(
      http.get(
        `https://musicbrainz.org/ws/2/release-group/${OK_COMPUTER}`,
        () =>
          HttpResponse.json({
            ...albumOkComputer,
            'artist-credit': [
              {
                ...credito,
                name: 'Outro',
                joinphrase: ' & ',
                artist: { ...credito.artist, id: OUTRO, name: 'Outro' },
              },
              credito,
            ],
          }),
      ),
    )
  })

  it('acompanha a jornada de quem não é o primeiro do crédito', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    abrirApp(`/album/${OK_COMPUTER}`)
    // O crédito inteiro já chegou do MusicBrainz.
    await screen.findByRole('link', { name: 'Outro' })
    expect(
      (await nav('Radiohead')).querySelectorAll('[aria-current="page"]'),
    ).toHaveLength(1)
    expect(
      screen.getByRole('link', { name: 'Voltar para Radiohead' }),
    ).toHaveAttribute('href', `/artista/${RADIOHEAD}`)
  })

  it('com só o primeiro artista conhecido, já abre com a jornada certa', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    await registro.darNota(
      { ...RETRATO, artista: 'Outro', artistaId: OUTRO },
      4,
    )
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        delay('infinite'),
      ),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    await nav('Radiohead')
    expect(
      screen.getByRole('link', { name: 'Voltar para Radiohead' }),
    ).toBeVisible()
  })

  it('vale a jornada que tem o disco, não a do primeiro do crédito', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    await comecar(OUTRO, 'Outro', false)
    abrirApp(`/album/${OK_COMPUTER}`)
    await nav('Radiohead')
  })

  it('com o disco em duas jornadas, vale a do artista de onde a pessoa veio', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    // No mesmo milissegundo, não haveria uma mexida por último.
    await delay(5)
    await comecar(OUTRO, 'Outro')
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    // Sem caminho, a mexida por último.
    await nav('Outro')
    await usuario.click(screen.getByRole('link', { name: 'Radiohead' }))
    await screen.findByRole('heading', { level: 1, name: 'Radiohead' })
    irPara(`/album/${OK_COMPUTER}`)
    await nav('Radiohead')
  })
})

describe('retrato do álbum', () => {
  const comTitulo = (mudanca: object) =>
    servidor.use(
      http.get(
        `https://musicbrainz.org/ws/2/release-group/${OK_COMPUTER}`,
        () => HttpResponse.json({ ...albumOkComputer, ...mudanca }),
      ),
    )

  it('abrir a página atualiza o título guardado', async () => {
    await registro.darNota({ ...RETRATO, titulo: 'OK Computr' }, 4)
    abrirApp(`/album/${OK_COMPUTER}`)
    await waitFor(async () =>
      expect((await guardado())?.retrato.titulo).toBe('OK Computer'),
    )
  })

  it('num disco de dois artistas, o retrato fica com o artista de onde veio', async () => {
    const outro = { ...RETRATO, artista: 'Outro', artistaId: 'outro' }
    await registro.darNota(outro, 4)
    const credito = albumOkComputer['artist-credit'][0]
    comTitulo({
      'artist-credit': [
        { ...credito, joinphrase: ' & ' },
        {
          ...credito,
          name: 'Outro',
          artist: { ...credito.artist, id: 'outro', name: 'Outro' },
        },
      ],
    })
    abrirApp(`/album/${OK_COMPUTER}`)
    await screen.findByRole('link', { name: 'Outro' })
    await seletor()
    expect((await guardado())?.retrato.artistaId).toBe('outro')
  })
})

describe('faixas (histórias 33, 38 e 39)', () => {
  const faixas = () => regiao('Faixas')
  const linhas = async () => {
    const secao = await faixas()
    return waitFor(() => within(secao).getAllByRole('listitem'))
  }
  const coracao = (titulo: string) =>
    screen.findByRole('button', { name: `Favoritar ${titulo}` })
  const LET_DOWN = faixasDe1997.media[0].tracks[4]
  const LIFT = faixasOknotok.media[1].tracks.find((t) => t.title === 'Lift')!

  it('mostra as faixas da original, com número, título, duração e o total', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    const lista = await linhas()
    expect(lista).toHaveLength(12)
    expect(lista[0]).toHaveTextContent(/^1\s*Airbag\s*4:44/)
    expect(await faixas()).toHaveTextContent('12 faixas · 53 min')
    expect(within(await faixas()).queryByText(/^Disco 1/)).toBeNull()
  })

  it('o ♥ guarda a gravação, com o álbum e a edição, e tem Desfazer', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await coracao('Let Down'))
    await waitFor(async () =>
      expect(await coracao('Let Down')).toHaveAttribute('aria-pressed', 'true'),
    )
    expect(await banco.favoritas.toArray()).toEqual([
      expect.objectContaining({
        gravacaoId: LET_DOWN.recording.id,
        albumId: OK_COMPUTER,
        edicaoId: ORIGINAL,
        retrato: {
          titulo: 'Let Down',
          posicao: '1.5',
          album: { ...RETRATO, data: '1997-05-21' },
        },
      }),
    ])
    expect(await faixas()).toHaveTextContent('1 favorita')

    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await waitFor(async () => expect(await banco.favoritas.count()).toBe(0))
    expect(await coracao('Let Down')).toHaveAttribute('aria-pressed', 'false')
  })

  it('vários ♥ seguidos deixam um aviso só, o do último', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await coracao('Airbag'))
    await screen.findByText('Airbag está nas suas favoritas.')
    await usuario.click(await coracao('Let Down'))
    await screen.findByText('Let Down está nas suas favoritas.')
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1)
    expect(await banco.favoritas.count()).toBe(2)
  })

  it('as faixas vêm antes do histórico, que no celular fica embaixo delas', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    const historico = await regiao('Suas escutas')
    expect(
      (await faixas()).compareDocumentPosition(historico) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('o ♥ dado numa edição aparece em outra com a mesma gravação, e sai das duas', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await coracao('Let Down'))
    await waitFor(async () => expect(await banco.favoritas.count()).toBe(1))
    await usuario.selectOptions(
      await seletor(),
      'Edição especial (digital, 2017), 23 faixas',
    )
    await waitFor(async () => expect(await linhas()).toHaveLength(23))
    expect(await coracao('Let Down')).toHaveAttribute('aria-pressed', 'true')
    expect(await coracao('Lift')).toHaveAttribute('aria-pressed', 'false')

    await usuario.click(await coracao('Let Down'))
    await waitFor(async () => expect(await banco.favoritas.count()).toBe(0))
  })

  it('um ♥ dado à mesma gravação em outro disco também aparece', async () => {
    await registro.favoritarFaixa({
      gravacaoId: LET_DOWN.recording.id,
      albumId: 'coletanea',
      edicaoId: 'edicao-da-coletanea',
      retrato: {
        titulo: 'Let Down',
        posicao: '1.1',
        album: { ...RETRATO, albumId: 'coletanea' },
      },
    })
    abrirApp(`/album/${OK_COMPUTER}`)
    await waitFor(async () =>
      expect(await coracao('Let Down')).toHaveAttribute('aria-pressed', 'true'),
    )
  })

  it('numa edição de dois discos, cada um tem o seu título', async () => {
    abrirApp(`/album/${OK_COMPUTER}?edicao=${OKNOTOK}`)
    const secao = await faixas()
    expect(
      await within(secao).findByRole('heading', { name: 'Disco 2' }),
    ).toBeInTheDocument()
    expect(
      within(within(secao).getByRole('list', { name: 'Disco 2' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(11)
  })

  it('uma edição longa traz todas as faixas, sem botão para abrir o resto', async () => {
    abrirApp(`/album/${OK_COMPUTER}?edicao=${OKNOTOK}`)
    await screen.findByText('Lift')
    expect(await linhas()).toHaveLength(23)
    expect(
      screen.queryByRole('button', { name: /^Ver (as|só as) \d+/ }),
    ).not.toBeInTheDocument()
  })

  it('?faixa= destaca a faixa e a traz à vista uma vez só', async () => {
    const rolar = vi.spyOn(Element.prototype, 'scrollIntoView')
    const usuario = abrirApp(
      `/album/${OK_COMPUTER}?edicao=${OKNOTOK}&faixa=${LIFT.recording.id}`,
    )
    const destacada = () =>
      waitFor(async () => {
        const atual = (await linhas()).filter((li) =>
          li.hasAttribute('aria-current'),
        )
        expect(atual).toHaveLength(1)
        return atual[0]
      })
    expect(await destacada()).toHaveTextContent('Lift')
    expect(rolar.mock.contexts).toEqual([await destacada()])
    await usuario.click(await coracao('Lift'))
    await waitFor(async () =>
      expect(await coracao('Lift')).toHaveAttribute('aria-pressed', 'true'),
    )
    expect(rolar).toHaveBeenCalledOnce()
    rolar.mockRestore()
  })

  it('com as faixas fora do ar, o resto da página fica e dá para tentar de novo', async () => {
    let fora = true
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release/:id', () =>
        fora
          ? new HttpResponse(null, { status: 503 })
          : HttpResponse.json(faixasDe1997),
      ),
    )
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const deNovo = await within(await faixas()).findByRole('button', {
      name: 'Tentar de novo',
    })
    expect(await regiao('Sua escuta')).toBeInTheDocument()
    fora = false
    await usuario.click(deNovo)
    expect(await linhas()).toHaveLength(12)
  })

  it('uma edição sem faixas no MusicBrainz diz isso', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.selectOptions(
      await seletor(),
      'Original (MiniDisc, 1997) · sem link',
    )
    expect(
      await screen.findByText('A Discoteca não tem as faixas desta edição.'),
    ).toBeInTheDocument()
  })
})

/** O "···" de uma faixa, igual em toda largura (decisão 0102). */
const menuDe = (faixa: string) =>
  screen.findByRole('button', { name: `Mais opções de ${faixa}` })
const porNumaLista = async (
  usuario: ReturnType<typeof abrirApp>,
  faixa: string,
) => {
  await usuario.click(await menuDe(faixa))
  await usuario.click(
    await screen.findByRole('button', { name: /^Pôr numa lista/ }),
  )
}

describe('as listas no "···" das faixas (histórias 40 e 41, decisões 0025 e 0102)', () => {
  const linhaDe = async (titulo: string) =>
    (await menuDe(titulo)).closest('li')!
  const painel = () => screen.findByRole('dialog', { name: /^Listas de / })
  const marca = async (nome: string) =>
    within(await painel()).findByRole('checkbox', { name: nome })
  const faixasDa = async (listaId: string) =>
    (await banco.itensLista.where('listaId').equals(listaId).toArray()).map(
      (i) => i.retrato.titulo,
    )
  const criar = async (nome: string) =>
    (await registro.criarLista(nome)).lista.id

  it('sem lista nenhuma, abre no campo do nome; criar já põe a faixa', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    const nome = within(await painel()).getByRole('textbox', {
      name: 'Nome da lista',
    })
    await waitFor(() => expect(nome).toHaveFocus())
    await usuario.type(nome, 'Calmas{Enter}')

    expect(await marca('Calmas')).toBeChecked()
    expect(await linhaDe('Let Down')).toHaveTextContent('Numa lista')
    expect(await linhaDe('Airbag')).not.toHaveTextContent('Numa lista')
    const [item] = await banco.itensLista.toArray()
    expect(item).toMatchObject({
      gravacaoId: faixasDe1997.media[0].tracks[4].recording.id,
      albumId: OK_COMPUTER,
      edicaoId: ORIGINAL,
      retrato: { titulo: 'Let Down', posicao: '1.5' },
    })
    // Pôr numa lista não registra nada no disco (história 51).
    expect(await banco.biblioteca.count()).toBe(0)

    expect(
      await screen.findByText('Lista Calmas criada com Let Down.'),
    ).toBeInTheDocument()
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await waitFor(async () => expect(await banco.listas.count()).toBe(0))
    expect(await banco.itensLista.count()).toBe(0)
  })

  it('nome vazio é recusado com mensagem, e o campo continua aberto', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    await usuario.click(
      within(await painel()).getByRole('button', { name: 'Criar' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dê um nome à lista.',
    )
    expect(screen.getByRole('textbox', { name: 'Nome da lista' })).toHaveFocus()
    expect(await banco.listas.count()).toBe(0)
  })

  it('marca várias listas sem fechar, em ordem alfabética, e desmarcar tira', async () => {
    const [praCorrer, calmas] = [
      await criar('Pra correr'),
      await criar('Calmas'),
    ]
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    // No celular o painel cobre as linhas: ele diz de qual faixa é.
    expect(within(await painel()).getByText('Let Down')).toBeInTheDocument()
    const nomes = within(await painel())
      .getAllByRole('checkbox')
      .map((c) => c.closest('label')?.textContent)
    expect(nomes).toEqual(['Calmas', 'Pra correr'])
    expect(await marca('Calmas')).toHaveFocus()

    await usuario.click(await marca('Calmas'))
    await waitFor(async () => expect(await marca('Calmas')).toBeChecked())
    await usuario.click(await marca('Pra correr'))
    await waitFor(async () => expect(await marca('Pra correr')).toBeChecked())
    expect(await faixasDa(calmas)).toEqual(['Let Down'])
    expect(await faixasDa(praCorrer)).toEqual(['Let Down'])
    // Um aviso por vez: em série, eles cobririam a lista.
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1)

    await usuario.click(await marca('Calmas'))
    await waitFor(async () => expect(await marca('Calmas')).not.toBeChecked())
    expect(await faixasDa(calmas)).toEqual([])
    expect(
      await screen.findByText('Let Down saiu da lista Calmas.'),
    ).toBeInTheDocument()
  })

  it('Ctrl+Z desfaz com o foco na marca que acabou de mudar', async () => {
    const calmas = await criar('Calmas')
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    await waitFor(async () => expect(await marca('Calmas')).toHaveFocus())
    await usuario.keyboard(' ')
    await screen.findByText('Let Down está na lista Calmas.')
    await usuario.keyboard('{Control>}z{/Control}')
    await waitFor(async () => expect(await faixasDa(calmas)).toEqual([]))
    expect(await marca('Calmas')).not.toBeChecked()
  })

  it('a faixa posta numa edição aparece marcada em outra, e sai das duas', async () => {
    const calmas = await criar('Calmas')
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    await usuario.click(await marca('Calmas'))
    await waitFor(async () => expect(await faixasDa(calmas)).toHaveLength(1))
    await usuario.selectOptions(
      await seletor(),
      'Edição especial (digital, 2017), 23 faixas',
    )
    expect(await linhaDe('Lift')).not.toHaveTextContent('Numa lista')
    expect(await linhaDe('Let Down')).toHaveTextContent('Numa lista')
    await porNumaLista(usuario, 'Let Down')
    expect(await marca('Calmas')).toBeChecked()
    await usuario.click(await marca('Calmas'))
    await waitFor(async () => expect(await faixasDa(calmas)).toEqual([]))
  })

  it('fecha pelo mesmo botão, por Esc e clicando fora', async () => {
    await criar('Calmas')
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    const fechado = () =>
      waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await porNumaLista(usuario, 'Let Down')
    await painel()
    await usuario.click(await menuDe('Let Down'))
    await fechado()

    await porNumaLista(usuario, 'Let Down')
    await painel()
    await usuario.keyboard('{Escape}')
    await fechado()
    expect(await menuDe('Let Down')).toHaveFocus()

    await porNumaLista(usuario, 'Let Down')
    await painel()
    await usuario.click(screen.getByRole('heading', { name: 'Faixas' }))
    await fechado()
  })

  it('a primeira lista aparece antes de a criação terminar: o foco fica no painel e o Esc fecha', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    const nome = within(await painel()).getByRole('textbox', {
      name: 'Nome da lista',
    })
    // A consulta ao vivo vê a lista gravada, e só depois a criação responde.
    const transacao = banco.transaction.bind(banco) as (
      ...args: unknown[]
    ) => Promise<unknown>
    let responder = () => {}
    const resposta = new Promise<void>((ok) => (responder = ok))
    vi.spyOn(banco, 'transaction').mockImplementation(((...args: unknown[]) =>
      transacao(...args).then(async (valor) => {
        await resposta
        return valor
      })) as never)
    await usuario.type(nome, 'Calmas{Enter}')

    expect(await marca('Calmas')).toBeChecked()
    expect(screen.queryByText(/criada com Let Down/)).toBeNull()
    responder()
    await screen.findByText('Lista Calmas criada com Let Down.')
    expect(screen.getByRole('button', { name: 'Nova lista' })).toHaveFocus()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: /^Listas de / })).toBeNull()
    expect(await menuDe('Let Down')).toHaveFocus()
  })

  it('com listas, Nova lista abre o campo ali mesmo e depois devolve o foco', async () => {
    await criar('Calmas')
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await porNumaLista(usuario, 'Let Down')
    await marca('Calmas')
    await usuario.click(screen.getByRole('button', { name: 'Nova lista' }))
    await usuario.type(
      await screen.findByRole('textbox', { name: 'Nome da lista' }),
      'Pra correr{Enter}',
    )
    expect(await marca('Pra correr')).toBeChecked()
    expect(await marca('Calmas')).not.toBeChecked()
    await screen.findByText('Lista Pra correr criada com Let Down.')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Nova lista' })).toHaveFocus(),
    )

    // No celular, dois avisos cobririam o painel: o novo toma o lugar.
    await usuario.click(await marca('Calmas'))
    await screen.findByText('Let Down está na lista Calmas.')
    expect(screen.queryByText(/criada com Let Down/)).toBeNull()
  })
})

describe('Crítica no álbum (histórias 52 a 60, decisão 0027)', () => {
  let consultas: string[]
  beforeEach(() => {
    consultas = []
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        const consulta = new URL(request.url).searchParams.get('query')!
        consultas.push(consulta)
        return HttpResponse.json(
          consulta.includes('P444') ? avaliacoesOkComputer : artigosOkComputer,
        )
      }),
      http.get('https://pt.wikipedia.org/w/api.php', () => {
        consultas.push('artigo')
        return HttpResponse.json(estudoOkComputer)
      }),
      http.get(
        'https://musicbrainz.org/ws/2/release-group/:id',
        ({ request }) => {
          if (new URL(request.url).searchParams.get('inc') !== 'ratings')
            return HttpResponse.json(albumOkComputer)
          consultas.push('público')
          return HttpResponse.json(notaDoPublico)
        },
      ),
    )
  })
  const aba = (name: string | RegExp) => screen.findByRole('tab', { name })
  const abrirCritica = () => abrirApp(`/album/${OK_COMPUTER}?aba=critica`)
  const linha = async (nome: string) =>
    (await screen.findByText(nome)).closest('li')!

  it('trancada antes da escuta: explica, e nada é consultado', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await aba('Crítica, trancada'))
    expect(
      await screen.findByText('A crítica abre depois da sua escuta'),
    ).toBeInTheDocument()
    expect(rotaAtual()).toBe(`/album/${OK_COMPUTER}?aba=critica`)
    // As faixas já chegaram: uma consulta indevida teria saído antes.
    await screen.findByText('Airbag')
    expect(consultas).toEqual([])
  })

  it('a primeira escuta abre a crítica, com você, a crítica e o público', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    expect(await linha('Média da crítica')).toHaveTextContent(
      'Média da crítica2 fontes5,0 de 5 estrelas',
    )
    expect(await linha('Você')).toHaveTextContent('Sem nota')
    expect(await linha('Público')).toHaveTextContent(
      '90 votos4,6 de 5 estrelas',
    )
    expect(await linha('AllMusic')).toHaveTextContent('5/5')
    expect(await linha('Album of the Year')).toHaveTextContent('94/100')
    await waitFor(async () => expect(await aba('Crítica')).toHaveFocus())
  })

  it('cada fonte leva à página dela, e as resenhas sem nota ficam em Para ler (decisão 0064)', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-01-10' })
    abrirCritica()
    expect(
      await screen.findByRole('link', {
        name: 'Ler a crítica de Album of the Year',
      }),
    ).toHaveAttribute('href', 'https://www.albumoftheyear.org/album/362')
    // As fontes chegam aos poucos, e a lista muda até a última.
    await waitFor(() => {
      const paraLer = screen.getByText('Para ler').nextElementSibling
      expect(paraLer).toHaveTextContent('Pitchfork')
      expect(paraLer).not.toHaveTextContent('AllMusic')
    })
  })

  it('a reescuta não troca de aba', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-01-10' })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Registrar reescuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    await screen.findByText('Reescuta de OK Computer registrada.')
    expect(await aba('Sua escuta')).toHaveAttribute('aria-selected', 'true')
  })

  it('Revelar agora pede confirmação, vale só para o disco e fica guardado', async () => {
    const usuario = abrirCritica()
    const revelar = () => screen.findByRole('button', { name: 'Revelar agora' })
    await usuario.click(await revelar())
    await usuario.click(
      await screen.findByRole('button', { name: 'Ouvir antes' }),
    )
    expect(await banco.revelacoes.count()).toBe(0)
    expect(consultas).toEqual([])

    await usuario.click(await revelar())
    await usuario.click(await screen.findByRole('button', { name: 'Revelar' }))
    expect(await linha('AllMusic')).toBeInTheDocument()
    await waitFor(async () => expect(await aba('Crítica')).toHaveFocus())
    expect((await banco.revelacoes.toArray()).map((r) => r.alvo)).toEqual([
      `disco:${OK_COMPUTER}`,
    ])
    // Revelar não marca o disco como ouvido.
    expect(await banco.escutas.count()).toBe(0)

    // O Desfazer tranca de novo (decisão 0053).
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(
      await screen.findByText('A crítica abre depois da sua escuta'),
    ).toBeInTheDocument()
    expect(await banco.revelacoes.count()).toBe(0)
  })

  it('"Sempre mostrar a crítica" abre sem escuta e sem confirmação', async () => {
    await banco.configuracoes.put({
      chave: 'sempreMostrarCritica',
      valor: true,
    })
    abrirCritica()
    expect(await linha('AllMusic')).toBeInTheDocument()
    expect(await aba('Crítica')).toBeInTheDocument()
  })

  it('apagar a única escuta tranca de novo', async () => {
    const { escuta } = await registro.registrarEscuta(RETRATO, {
      data: '2026-01-10',
    })
    abrirCritica()
    await linha('AllMusic')
    await registro.apagarEscuta(escuta.id)
    expect(
      await screen.findByText('A crítica abre depois da sua escuta'),
    ).toBeInTheDocument()
    expect(screen.queryByText('AllMusic')).not.toBeInTheDocument()
  })

  it('sem notas no Wikidata, diz isso; sem votos, o público não aparece', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json({ results: { bindings: [] } }),
      ),
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        HttpResponse.json({
          ...albumOkComputer,
          rating: { value: null, 'votes-count': 0 },
        }),
      ),
    )
    await registro.registrarEscuta(RETRATO, { data: '2026-01-10', nota: 4 })
    abrirCritica()
    expect(await linha('Média da crítica')).toHaveTextContent(
      'Sem notas da crítica',
    )
    expect(await linha('Você')).toHaveTextContent('4 de 5 estrelas')
    expect(screen.queryByText('Público')).not.toBeInTheDocument()
    expect(screen.queryByText('Fontes')).not.toBeInTheDocument()
  })

  it('trocar de aba não perde a edição do endereço', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}?edicao=xyz`)
    await usuario.click(await aba(/^Crítica/))
    await waitFor(() => expect(rotaAtual()).toContain('edicao=xyz&aba=critica'))
    await usuario.click(await aba('Sua escuta'))
    await waitFor(() =>
      expect(rotaAtual()).toBe(`/album/${OK_COMPUTER}?edicao=xyz`),
    )
  })
})

describe('Na época e o estudo (histórias 55, 56 e 61 a 63, decisão 0028)', () => {
  /** O que a Wikipedia responde; undefined, sem artigo no Wikidata. */
  let extrato: string | undefined
  const TITULO_EM_INGLES = {
    results: {
      bindings: [
        {
          album: { value: 'http://www.wikidata.org/entity/Q1' },
          lingua: { value: 'en' },
          titulo: { value: 'OK Computer' },
        },
      ],
    },
  }
  beforeEach(() => {
    extrato = estudoOkComputer.query.pages[0].extract
    const responder = () =>
      HttpResponse.json({
        query: { pages: [{ title: 'OK Computer', extract: extrato }] },
      })
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        const consulta = new URL(request.url).searchParams.get('query')!
        if (consulta.includes('P444'))
          return HttpResponse.json({ results: { bindings: [] } })
        return HttpResponse.json(
          extrato === undefined
            ? { results: { bindings: [] } }
            : artigosOkComputer,
        )
      }),
      http.get('https://pt.wikipedia.org/w/api.php', responder),
      http.get('https://en.wikipedia.org/w/api.php', responder),
      http.get('https://musicbrainz.org/ws/2/release-group', () =>
        HttpResponse.json({
          'release-group-count': gruposDaRadiohead.length,
          'release-groups': gruposDaRadiohead,
        }),
      ),
    )
  })
  const ouvir = () => registro.registrarEscuta(RETRATO, { data: '2026-01-10' })
  const naEpoca = () => screen.findByRole('region', { name: 'Na época' })

  it('contexto, data, formação e o que mudou desde o anterior', async () => {
    await ouvir()
    abrirApp(`/album/${OK_COMPUTER}?aba=critica`)
    const bloco = await naEpoca()
    expect(bloco).toHaveTextContent('Lançamento21 mai 1997')
    expect(bloco).toHaveTextContent(
      'FormaçãoColin Greenwood, Ed O’Brien, Jonny Greenwood, Philip Selway e Thom Yorke',
    )
    expect(bloco).toHaveTextContent('Desde The Bends2 anos')
    expect(bloco.querySelector('p')!.textContent.length).toBeGreaterThan(80)
    expect(
      within(bloco).getByRole('link', { name: 'Ler o estudo completo' }),
    ).toHaveAttribute('href', `/album/${OK_COMPUTER}/estudo`)
  })

  it('com dados parciais, só o que tem: sem artigo e sem artista', async () => {
    extrato = undefined
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/artist/:mbid', () =>
        HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
      ),
    )
    await ouvir()
    abrirApp(`/album/${OK_COMPUTER}?aba=critica`)
    const bloco = await naEpoca()
    expect(bloco).toHaveTextContent('Lançamento21 mai 1997')
    expect(bloco).not.toHaveTextContent('Formação')
    expect(within(bloco).queryByRole('link')).not.toBeInTheDocument()
    expect(
      screen.getByText('A Discoteca ainda não tem um estudo deste disco.'),
    ).toBeInTheDocument()
  })

  it('Sobre o disco só aparece com a crítica liberada', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    await screen.findByText('Airbag')
    expect(
      screen.queryByRole('region', { name: 'Sobre o disco' }),
    ).not.toBeInTheDocument()
    await ouvir()
    const sobre = await screen.findByRole('region', { name: 'Sobre o disco' })
    expect(
      await within(sobre).findByRole('heading', { name: 'Gravação' }),
    ).toBeInTheDocument()
    expect(
      within(sobre).getByRole('heading', { name: 'Legado' }),
    ).toBeInTheDocument()
  })

  it('o estudo completo, por partes, com o resto em Mais e o crédito', async () => {
    await ouvir()
    abrirApp(`/album/${OK_COMPUTER}/estudo`)
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Sobre OK Computer',
      }),
    ).toBeInTheDocument()
    await screen.findByRole('heading', { level: 2, name: 'Contexto' })
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['Contexto', 'Gravação', 'Recepção', 'Legado', 'Mais'])
    expect(
      screen.getByRole('link', {
        name: 'OK Computer, na Wikipedia (abre em outra aba)',
      }),
    ).toHaveAttribute('href', 'https://pt.wikipedia.org/wiki/OK_Computer')
    expect(document.title).toContain('Estudo de OK Computer')
  })

  it('o estudo segue a trava: sem escuta, pede a revelação', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}/estudo`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Revelar agora' }),
    )
    expect(
      screen.queryByRole('heading', { name: 'Contexto' }),
    ).not.toBeInTheDocument()
    await usuario.click(await screen.findByRole('button', { name: 'Revelar' }))
    expect(
      await screen.findByRole('heading', { name: 'Contexto' }),
    ).toBeInTheDocument()
  })

  it('marcação no texto da Wikipedia aparece como texto', async () => {
    extrato = '<img src=x onerror=alert(1)> Olá\n== Contexto ==\n<b>Oi</b>'
    await ouvir()
    abrirApp(`/album/${OK_COMPUTER}/estudo`)
    expect(await screen.findByText('<b>Oi</b>')).toBeInTheDocument()
    expect(document.querySelector('article img, article b')).toBeNull()
  })

  it('só em inglês, avisa', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json(TITULO_EM_INGLES),
      ),
    )
    await ouvir()
    abrirApp(`/album/${OK_COMPUTER}/estudo`)
    expect(
      await screen.findByText(
        'Em inglês: a Wikipedia em português ainda não tem este artigo.',
      ),
    ).toBeInTheDocument()
  })
})

describe('Ouvindo agora (histórias 64 a 67, decisão 0029)', () => {
  const OUVINDO = `/ouvindo/${OK_COMPUTER}`
  /** O jsdom não tem Wake Lock; aqui, uma trava de mentira. */
  function comTrava() {
    const soltar = vi.fn(async () => {})
    const pedir = vi.fn(async () => ({
      released: false,
      release: soltar,
      addEventListener: () => {},
    }))
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request: pedir },
    })
    return { pedir, soltar }
  }
  afterEach(() => void Reflect.deleteProperty(navigator, 'wakeLock'))

  it('do Álbum, na edição do endereço, com as faixas, o ♥ e o Spotify', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}?edicao=${faixasOknotok.id}`)
    await usuario.click(
      await screen.findByRole('link', { name: 'Ouvindo agora' }),
    )
    await waitFor(() =>
      expect(rotaAtual()).toBe(`${OUVINDO}?edicao=${faixasOknotok.id}`),
    )
    // O título do Álbum é igual e só sai quando a tela nova chega.
    await waitFor(() =>
      expect(document.title).toBe('Ouvindo OK Computer · Discoteca'),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
    const faixas = await regiao('Faixas')
    await waitFor(() =>
      expect(within(faixas).getAllByRole('listitem')).toHaveLength(23),
    )
    expect(
      screen.getByRole('link', { name: 'Escutar no Spotify: OK Computer' }),
    ).toBeInTheDocument()
    await usuario.click(
      within(faixas).getByRole('button', { name: 'Favoritar Lucky' }),
    )
    await waitFor(async () => expect(await banco.favoritas.count()).toBe(1))
  })

  it('abrir a tela não registra nem muda a situação; sem Wake Lock, sem erro', async () => {
    abrirApp(OUVINDO)
    await screen.findByText('Airbag')
    expect(await banco.escutas.count()).toBe(0)
    expect(await guardado()).toBeUndefined()
    expect(screen.queryByText(/A tela fica acesa/)).not.toBeInTheDocument()
  })

  it('Registrar escuta pede a confirmação; salva, fica na tela, com a crítica à mão', async () => {
    const usuario = abrirApp(OUVINDO)
    const registrar = await screen.findByRole('button', {
      name: 'Registrar escuta',
    })
    await usuario.click(registrar)
    await usuario.click(await screen.findByRole('button', { name: 'Fechar' }))
    expect(await banco.escutas.count()).toBe(0)
    expect(screen.queryByRole('link', { name: 'Ver a crítica' })).toBeNull()

    await usuario.click(registrar)
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    const critica = await screen.findByRole('link', { name: 'Ver a crítica' })
    expect(rotaAtual()).toBe(OUVINDO)
    expect(await banco.escutas.count()).toBe(1)
    expect(
      screen.getByRole('button', { name: 'Registrar reescuta' }),
    ).toBeInTheDocument()
    await usuario.click(critica)
    expect(rotaAtual()).toBe(`/album/${OK_COMPUTER}?aba=critica`)
  })

  it('Sua nota se dá a qualquer momento, sem registrar escuta', async () => {
    const usuario = abrirApp(OUVINDO)
    const estrelas = await screen.findByRole('slider', { name: 'Sua nota' })
    act(() => estrelas.focus())
    await usuario.keyboard('{End}')
    await waitFor(async () => expect((await guardado())?.nota).toBe(5))
    expect(await banco.escutas.count()).toBe(0)
  })

  const anotar = async (
    usuario: ReturnType<typeof abrirApp>,
    faixa: string,
    estado: string,
  ) => {
    await usuario.click(await menuDe(faixa))
    await usuario.click(
      await screen.findByRole('button', { name: `Nota e anotação: ${estado}` }),
    )
  }
  const linhaDe = async (faixa: string) =>
    within((await menuDe(faixa)).closest('li')!)
  const janela = async () => within(await screen.findByRole('dialog'))

  it('a faixa guarda nota e anotação, que se mudam, se apagam e se desfazem', async () => {
    const usuario = abrirApp(OUVINDO)
    await anotar(usuario, 'Lucky', 'vazias')
    let dentro = await janela()
    expect(dentro.getByText(/^Faixa 11 · \d+ \w{3} \d{4}$/)).toBeInTheDocument()
    expect(dentro.queryByRole('button', { name: 'Apagar' })).toBeNull()
    act(() => dentro.getByRole('slider', { name: 'Nota da faixa' }).focus())
    await usuario.keyboard('{End}{ArrowLeft}')
    await usuario.type(dentro.getByLabelText('Anotação'), '  A guitarra.  ')
    await usuario.click(dentro.getByRole('button', { name: 'Salvar' }))

    // A lista pode ser refeita quando o disco acaba de chegar: a linha se
    // procura de novo a cada tentativa.
    const mostraANota = () =>
      waitFor(async () => {
        const linha = await linhaDe('Lucky')
        expect(linha.getByText('4,5')).toBeInTheDocument()
        expect(linha.getByText('Com anotação')).toBeInTheDocument()
      })
    await mostraANota()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(await banco.anotacoes.toArray()).toMatchObject([
      { albumId: OK_COMPUTER, nota: 4.5, texto: 'A guitarra.' },
    ])

    await anotar(usuario, 'Lucky', '4,5 de 5 estrelas, com anotação')
    dentro = await janela()
    expect(dentro.getByLabelText('Anotação')).toHaveValue('A guitarra.')
    await usuario.click(dentro.getByRole('button', { name: 'Apagar' }))
    await waitFor(async () =>
      expect((await linhaDe('Lucky')).queryByText('4,5')).toBeNull(),
    )
    expect(await banco.anotacoes.count()).toBe(0)
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await mostraANota()
  })

  it('fechar com algo por salvar avisa antes', async () => {
    const usuario = abrirApp(OUVINDO)
    await anotar(usuario, 'Lucky', 'vazias')
    const dentro = await janela()
    await usuario.type(dentro.getByLabelText('Anotação'), 'Quase')
    await usuario.click(dentro.getByRole('button', { name: 'Fechar' }))
    expect(dentro.getByRole('alert')).toHaveTextContent(
      'Você ainda não salvou o que mudou.',
    )
    await usuario.click(
      dentro.getByRole('button', { name: 'Fechar sem salvar' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await banco.anotacoes.count()).toBe(0)
  })

  it('a anotação de outra edição aparece pelo título e se muda no lugar', async () => {
    await registro.anotarFaixa(
      {
        gravacaoId: 'outra-gravacao',
        albumId: OK_COMPUTER,
        edicaoId: 'outra-edicao',
        retrato: { titulo: 'Lucky', posicao: '1.11', album: RETRATO },
      },
      { texto: 'Do remaster.' },
    )
    const usuario = abrirApp(OUVINDO)
    await anotar(usuario, 'Lucky', 'Sem nota, com anotação')
    const dentro = await janela()
    act(() => dentro.getByRole('slider').focus())
    await usuario.keyboard('{End}')
    await usuario.click(dentro.getByRole('button', { name: 'Salvar' }))
    expect(
      await (await linhaDe('Lucky')).findByText('Sua nota:'),
    ).toBeInTheDocument()
    expect(await banco.anotacoes.toArray()).toMatchObject([
      { gravacaoId: 'outra-gravacao', nota: 5, texto: 'Do remaster.' },
    ])
  })

  it('no Álbum, o mesmo menu, com o texto embaixo da linha', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await anotar(usuario, 'Lucky', 'vazias')
    const dentro = await janela()
    await usuario.type(dentro.getByLabelText('Anotação'), 'A guitarra.')
    await usuario.click(dentro.getByRole('button', { name: 'Salvar' }))
    expect(
      await (await linhaDe('Lucky')).findByText('A guitarra.'),
    ).toBeInTheDocument()
  })

  it('o menu leva às listas também em Ouvindo agora', async () => {
    const { lista } = await registro.criarLista('Viagem')
    const usuario = abrirApp(OUVINDO)
    await porNumaLista(usuario, 'Lucky')
    await usuario.click(await screen.findByRole('checkbox', { name: 'Viagem' }))
    await waitFor(async () =>
      expect(await banco.itensLista.toArray()).toMatchObject([
        { listaId: lista.id, retrato: { titulo: 'Lucky' } },
      ]),
    )
  })

  it('mantém a tela acesa enquanto estiver aberta', async () => {
    const { pedir, soltar } = comTrava()
    const usuario = abrirApp(OUVINDO)
    expect(await screen.findByText(/A tela fica acesa/)).toBeInTheDocument()
    expect(pedir).toHaveBeenCalledWith('screen')
    await usuario.click(
      screen.getByRole('link', { name: 'Voltar para OK Computer' }),
    )
    await waitFor(() => expect(soltar).toHaveBeenCalled())
  })
})

describe('Concluir depois do login (decisão 0070)', () => {
  const voltarDoLogin = (intencao: Intencao) => {
    irPara(`/album/${OK_COMPUTER}`)
    guardarIntencao(ambienteDoModo('production'), intencao)
    return abrirApp(`/album/${OK_COMPUTER}`, contaFalsa(ANA).servico)
  }
  beforeEach(async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
  })

  it('a nota tocada fica guardada, com o Desfazer', async () => {
    const usuario = voltarDoLogin({
      tipo: 'nota',
      albumId: OK_COMPUTER,
      nota: 4.5,
    })
    expect(
      await screen.findByText('Sua nota de OK Computer: 4,5.'),
    ).toBeInTheDocument()
    expect((await banco.biblioteca.get(OK_COMPUTER))?.nota).toBe(4.5)
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(async () =>
      expect((await banco.biblioteca.get(OK_COMPUTER))?.nota).toBeUndefined(),
    )
  })

  it('guardar o link abre o campo quando as edições chegam', async () => {
    voltarDoLogin({ tipo: 'link' })
    // O foco vem num efeito, depois de o campo entrar na tela.
    const campo = await screen.findByRole('textbox', {
      name: 'Link do álbum no Spotify',
    })
    await waitFor(() => expect(campo).toHaveFocus())
  })

  it('o ♥ de quem já o tinha na conta continua', async () => {
    await registro.alternarFavorito(RETRATO)
    voltarDoLogin({ tipo: 'favorito', retrato: RETRATO })
    expect(
      await screen.findByText('OK Computer já está nos seus favoritos.'),
    ).toBeInTheDocument()
    expect((await banco.biblioteca.get(OK_COMPUTER))?.favorito).toBe(true)
  })

  it('quem já tinha ouvido registra uma reescuta', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-12-01' })
    voltarDoLogin({ tipo: 'escuta', retrato: RETRATO })
    expect(
      await screen.findByRole('dialog', { name: /^Registrar reescuta/ }),
    ).toBeInTheDocument()
  })
})

describe('Conversa do disco (decisão 0068)', () => {
  const BIA = { id: 'conta-bia', arroba: 'bia', nome: 'Bia Lima' }
  const EU = { id: ANA.id, arroba: 'ana' }
  const CAMPO = 'Comente este disco'
  let comunidade: ComunidadeFalsa
  let conversa: ConversaFalsa
  beforeEach(async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    await registro.registrarEscuta(RETRATO, { data: '2026-12-01' })
    comunidade = new ComunidadeFalsa(ANA.id)
    comunidade.perfis.push(EU, BIA)
    conversa = new ConversaFalsa()
    conversa.conversas = [
      {
        id: 'c-1',
        autor: BIA,
        texto: 'O lado B é melhor.',
        criadoEm: '2026-12-20T10:00:00.000Z',
        curtidas: 1,
        curti: false,
        respostas: [
          {
            id: 'c-2',
            autor: EU,
            texto: 'Concordo.',
            criadoEm: '2026-12-21T10:00:00.000Z',
            curtidas: 0,
            curti: false,
          },
        ],
      },
    ]
  })
  const abrirConversa = (resto = '') =>
    abrirApp(
      `/album/${OK_COMPUTER}?aba=comunidade${resto}`,
      contaFalsa(ANA, comunidade, undefined, conversa).servico,
    )

  it('comenta, e o campo guarda o texto se o envio falhar', async () => {
    const usuario = abrirConversa()
    expect(await screen.findByText('2 comentários')).toBeInTheDocument()
    const campo = screen.getByLabelText(CAMPO)
    const botao = screen.getByRole('button', { name: 'Comentar' })
    expect(botao).toBeDisabled()
    await usuario.type(campo, 'Que disco.')
    conversa.falhar = 'limite'
    await usuario.click(botao)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'São até 20 comentários por hora.',
    )
    expect(campo).toHaveValue('Que disco.')
    await usuario.click(botao)
    expect(await screen.findByText('3 comentários')).toBeInTheDocument()
    expect(campo).toHaveValue('')
    expect(
      screen.getAllByRole('article', { name: /^Comentário de/ })[0],
    ).toHaveTextContent('Que disco.')
  })

  it('o primeiro comentário pede o @', async () => {
    comunidade.perfis = [BIA]
    const usuario = abrirConversa()
    await usuario.type(await screen.findByLabelText(CAMPO), 'Oi.')
    const botao = screen.getByRole('button', { name: 'Comentar' })
    await waitFor(() => expect(botao).toBeEnabled())
    await usuario.click(botao)
    expect(conversa.conversas).toHaveLength(1)
    await usuario.click(
      await screen.findByRole('button', { name: 'Guardar e comentar' }),
    )
    expect(await screen.findByText('3 comentários')).toBeInTheDocument()
    expect(comunidade.perfis).toHaveLength(2)
  })

  it('responde a uma resposta na mesma conversa, com o @ no campo', async () => {
    const usuario = abrirConversa()
    const abrir = await screen.findByRole('button', {
      name: 'Responder a @ana',
    })
    await usuario.click(abrir)
    const campo = screen.getByRole('textbox', {
      name: 'Responder a @ana',
    })
    expect(campo).toHaveFocus()
    expect(campo).toHaveValue('@ana ')
    await usuario.type(campo, 'e o lado A?')
    await usuario.click(screen.getByRole('button', { name: 'Responder' }))
    expect(await screen.findByText('@ana e o lado A?')).toBeInTheDocument()
    expect(conversa.conversas![0].respostas).toHaveLength(2)
    expect(screen.queryByRole('textbox', { name: /^Responder a/ })).toBeNull()
  })

  it('curte e denuncia o dos outros; apaga só o próprio', async () => {
    const usuario = abrirConversa()
    const daBia = await screen.findByRole('article', {
      name: 'Comentário de @bia',
    })
    expect(within(daBia).queryByRole('button', { name: /^Apagar/ })).toBeNull()
    await usuario.click(
      within(daBia).getByRole('button', {
        name: 'Curtir o comentário de @bia',
      }),
    )
    await waitFor(() => expect(conversa.conversas![0].curtidas).toBe(2))
    await usuario.click(screen.getByRole('button', { name: 'Mais' }))
    await usuario.click(screen.getByRole('button', { name: 'Denunciar' }))
    await usuario.click(screen.getByRole('button', { name: 'Enviar denúncia' }))
    expect(await screen.findByText('Denúncia enviada')).toBeInTheDocument()
    expect(conversa.denuncias).toEqual([
      { id: 'c-1', motivo: 'spam', detalhe: undefined },
    ])
    await usuario.click(screen.getByRole('button', { name: 'Fechar' }))

    await usuario.click(
      screen.getByRole('button', { name: 'Apagar o seu comentário' }),
    )
    await usuario.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Apagar',
      }),
    )
    expect(await screen.findByText('1 comentário')).toBeInTheDocument()
    expect(screen.queryByText('Concordo.')).toBeNull()
  })

  it('o apagado que tinha resposta deixa o lugar', async () => {
    Object.assign(conversa.conversas![0], {
      autor: undefined,
      texto: undefined,
    })
    abrirConversa()
    expect(
      await screen.findByText('Este comentário foi apagado.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Concordo.')).toBeInTheDocument()
    expect(screen.getByText('1 comentário')).toBeInTheDocument()
  })

  it('um aviso leva ao comentário', async () => {
    abrirConversa('&comentario=c-2')
    await waitFor(() =>
      expect(
        screen.getByRole('article', { name: 'Comentário de @ana' }),
      ).toHaveFocus(),
    )
  })

  it('sem o SQL no servidor, a aba segue sem a conversa', async () => {
    conversa.conversas = null
    abrirConversa()
    await screen.findByText(/Ninguém publicou uma resenha/)
    await waitFor(() => expect(screen.queryByLabelText(CAMPO)).toBeNull())
  })
})

describe('Comunidade no álbum (Fase 9)', () => {
  const BIA = { id: 'conta-bia', arroba: 'bia', nome: 'Bia Lima' }
  let comunidade: ComunidadeFalsa
  beforeEach(async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    comunidade = new ComunidadeFalsa(ANA.id)
    comunidade.perfis.push(BIA)
    comunidade.numeros.set(OK_COMPUTER, { resenhas: 3, media: 4.5 })
    comunidade.publicacoes.push({
      id: 'p-bia',
      tipo: 'resenha',
      autor: BIA,
      publicadaEm: '2026-12-20T10:00:00.000Z',
      curtidas: 2,
      curti: false,
      albumId: OK_COMPUTER,
      retrato: RETRATO,
      data: '2026-12-19',
      nota: 5,
      resenha: 'Um disco que envelheceu bem.',
    })
  })
  const abrirComConta = (hash: string) =>
    abrirApp(hash, contaFalsa(ANA, comunidade).servico)
  const aba = (name: string | RegExp) => screen.findByRole('tab', { name })

  it('sem conta, não há a aba Comunidade', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    await aba('Sua escuta')
    expect(
      screen.queryByRole('tab', { name: /Comunidade/ }),
    ).not.toBeInTheDocument()
  })

  it('trancada antes da escuta, como a crítica', async () => {
    const usuario = abrirComConta(`/album/${OK_COMPUTER}`)
    await usuario.click(await aba('Comunidade, trancada'))
    expect(
      await screen.findByText('A comunidade abre depois da sua escuta'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Um disco que envelheceu bem.')).toBeNull()
  })

  it('depois da escuta: os números do site e as resenhas publicadas', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-12-01' })
    abrirComConta(`/album/${OK_COMPUTER}?aba=comunidade`)
    expect(
      await screen.findByText('3 resenhas publicadas · média 4,5 de 5'),
    ).toBeInTheDocument()
    expect(screen.getByText('Um disco que envelheceu bem.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Bia Lima' })).toHaveAttribute(
      'href',
      '/pessoa/bia',
    )
  })

  it('curtir mostra na hora e grava na comunidade', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-12-01' })
    const usuario = abrirComConta(`/album/${OK_COMPUTER}?aba=comunidade`)
    const curtir = await screen.findByRole('button', {
      name: 'Curtir a resenha de OK Computer',
    })
    expect(curtir).toHaveAttribute('aria-pressed', 'false')
    await usuario.click(curtir)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Curtir a resenha de OK Computer' }),
      ).toHaveAttribute('aria-pressed', 'true'),
    )
    expect(comunidade.publicacoes[0].curti).toBe(true)
    expect(comunidade.publicacoes[0].curtidas).toBe(3)
  })

  it('três resenhas em destaque; as outras abrem com um toque', async () => {
    await registro.registrarEscuta(RETRATO, { data: '2026-12-01' })
    for (const n of [2, 3, 4])
      comunidade.publicacoes.push({
        ...(comunidade.publicacoes[0] as ResenhaPublica),
        id: `p-${n}`,
        publicadaEm: `2026-12-1${n}T10:00:00.000Z`,
        resenha: `Resenha ${n}.`,
      })
    const usuario = abrirComConta(`/album/${OK_COMPUTER}?aba=comunidade`)
    await screen.findByText('Um disco que envelheceu bem.')
    expect(screen.queryByText('Resenha 2.')).toBeNull()
    await usuario.click(
      screen.getByRole('button', { name: 'Ver as 4 resenhas' }),
    )
    expect(screen.getByText('Resenha 2.')).toBeInTheDocument()
  })

  it('a primeira publicação pede o @ e publica a escuta', async () => {
    const { escuta } = await registro.registrarEscuta(RETRATO, {
      data: '2026-12-01',
      nota: 4,
      resenha: 'Paranoid Android ainda impressiona.',
    })
    const usuario = abrirComConta(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', {
        name: /^Publicar a escuta de /,
      }),
    )
    await usuario.click(screen.getByRole('button', { name: /^Todos/ }))
    expect(
      await screen.findByRole('heading', { name: 'Escolha o seu @' }),
    ).toBeInTheDocument()
    const campo = screen.getByLabelText('Seu @')
    expect(campo).toHaveValue('ana_souza')
    await usuario.clear(campo)
    await usuario.type(campo, 'bia')
    await usuario.click(
      screen.getByRole('button', { name: 'Guardar e publicar' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esse @ já é de alguém',
    )
    await usuario.clear(campo)
    await usuario.type(campo, 'ana')
    await usuario.click(
      screen.getByRole('button', { name: 'Guardar e publicar' }),
    )
    expect(
      await screen.findByText('Publicada na comunidade.'),
    ).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([
      expect.objectContaining({
        tipo: 'resenha',
        origemId: escuta.id,
        quemVe: 'todos',
      }),
    ])
    expect(
      await screen.findByRole('button', {
        name: /^Todos: quem vê a escuta de/,
      }),
    ).toBeInTheDocument()
  })

  it('o + do cabeçalho põe o disco numa lista de discos', async () => {
    const usuario = abrirComConta(`/album/${OK_COMPUTER}`)
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Listas de OK Computer: nenhuma',
      }),
    )
    await usuario.type(
      screen.getByRole('textbox', { name: 'Nome da lista' }),
      'Discos da vida{Enter}',
    )
    expect(
      await screen.findByRole('button', {
        name: 'Listas de OK Computer: 1 lista',
      }),
    ).toBeInTheDocument()
    const [lista] = await banco.listas.toArray()
    expect(lista).toMatchObject({
      nome: 'Discos da vida',
      discos: [{ albumId: OK_COMPUTER, titulo: 'OK Computer' }],
    })
    // Uma lista de discos não entra nas das faixas.
    await porNumaLista(usuario, 'Airbag')
    await screen.findByRole('dialog', { name: 'Listas de Airbag' })
    expect(
      screen.queryByRole('checkbox', { name: 'Discos da vida' }),
    ).toBeNull()
  })
})

describe('Álbum sem conta (decisão 0060)', () => {
  const vazias = async () =>
    (await Promise.all(banco.tables.map((t) => t.count()))).every(
      (quantos) => quantos === 0,
    )

  it('mostra o disco; ♥, situação, nota e listas pedem a conta', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`, contaFalsa().servico)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()

    const pede = async (botao: RegExp | string, para: string) => {
      const [alvo] = await screen.findAllByRole('button', { name: botao })
      await usuario.click(alvo!)
      expect(
        await screen.findByRole('dialog', {
          name: `Crie a conta para ${para}`,
        }),
      ).toBeInTheDocument()
      await usuario.click(screen.getByRole('button', { name: 'Agora não' }))
      expect(screen.queryByRole('dialog')).toBeNull()
    }
    await pede('Favoritar o álbum OK Computer', 'guardar seus favoritos')
    await pede('Registrar escuta', 'registrar sua escuta')
    await usuario.click(await menuDe('Airbag'))
    await pede(/^Nota e anotação/, 'anotar suas faixas')
    await usuario.click(await menuDe('Airbag'))
    await pede('Pôr numa lista', 'montar suas listas')
    expect(await vazias()).toBe(true)
  })

  it('Revelar agora vale na visita, sem guardar no navegador', async () => {
    const usuario = abrirApp(
      `/album/${OK_COMPUTER}?aba=critica`,
      contaFalsa().servico,
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Revelar agora' }),
    )
    await usuario.click(await screen.findByRole('button', { name: 'Revelar' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Revelar agora' }),
      ).toBeNull(),
    )
    expect(await vazias()).toBe(true)
    // O Desfazer tranca de novo.
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(
      await screen.findByRole('button', { name: 'Revelar agora' }),
    ).toBeInTheDocument()
  })
})

describe('Correções no Álbum (decisão 0063)', () => {
  const NOVO = 'https://open.spotify.com/album/1234567890123456789012'
  const sugerir = { name: 'Sugerir correção' }
  beforeEach(async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
  })

  it('sem o @, escolhe um; depois sugere, com os erros no campo', async () => {
    const { servico, correcoes, comunidade } = contaFalsa(ANA)
    const usuario = abrirApp(`/album/${OK_COMPUTER}`, servico)
    const botao = await screen.findByRole('button', sugerir)
    await waitFor(() => expect(botao).toBeEnabled())
    await usuario.click(botao)
    await usuario.click(
      await screen.findByRole('button', { name: 'Guardar e continuar' }),
    )
    expect(comunidade.perfis).toHaveLength(1)

    await usuario.type(
      await screen.findByLabelText('Gênero principal'),
      'rock alternativo',
    )
    await usuario.type(
      screen.getByLabelText('Link que prova'),
      'javascript:alert(1)',
    )
    await usuario.click(screen.getByRole('button', { name: 'Enviar sugestão' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('https://')
    expect(screen.getByLabelText('Link que prova')).toHaveFocus()
    expect(correcoes.todas).toEqual([])

    await usuario.clear(screen.getByLabelText('Link que prova'))
    await usuario.type(
      screen.getByLabelText('Link que prova'),
      'https://exemplo.com/a',
    )
    await usuario.click(screen.getByRole('button', { name: 'Enviar sugestão' }))
    expect(await screen.findByText(/Sugestão enviada/)).toBeInTheDocument()
    expect(correcoes.todas).toEqual([
      expect.objectContaining({
        albumId: OK_COMPUTER,
        campo: 'genero',
        valor: { nome: 'rock alternativo' },
        prova: 'https://exemplo.com/a',
        retrato: { titulo: 'OK Computer', artista: 'Radiohead' },
      }),
    ])
  })

  it('sem o servidor das correções, a página fica como antes', async () => {
    const { servico, correcoes } = contaFalsa(ANA)
    correcoes.aceitas = async () => {
      throw new Error('sem a tabela')
    }
    abrirApp(`/album/${OK_COMPUTER}`, servico)
    expect(
      await screen.findByRole('link', {
        name: 'Escutar no Spotify: OK Computer',
      }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Informações do disco' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', sugerir)).toBeNull()
  })

  it('o que é do MusicBrainz leva à página de lá', async () => {
    const { servico, comunidade } = contaFalsa(ANA)
    comunidade.perfis.push({ id: ANA.id, arroba: 'ana' })
    const usuario = abrirApp(`/album/${OK_COMPUTER}`, servico)
    const botao = await screen.findByRole('button', sugerir)
    await waitFor(() => expect(botao).toBeEnabled())
    await usuario.click(botao)
    await usuario.click(await screen.findByLabelText(/^Nome, data, faixas/))
    expect(screen.getByRole('link', { name: 'Nome do disco' })).toHaveAttribute(
      'href',
      `https://musicbrainz.org/release-group/${OK_COMPUTER}/edit`,
    )
    expect(screen.queryByRole('button', { name: 'Enviar sugestão' })).toBeNull()
  })

  it('a aceita vale até sem conta: gênero, link e crítica sem a nota', async () => {
    const { servico, correcoes } = contaFalsa()
    const base = {
      albumId: OK_COMPUTER,
      retrato: { titulo: 'OK Computer', artista: 'Radiohead' },
      prova: 'https://exemplo.com/a',
      estado: 'aceita' as const,
      criadaEm: '2026-12-20T10:00:00.000Z',
      minha: false,
    }
    const original = [...edicoesOkComputer.releases]
      .filter((e) => e.date === '1997-05-21')
      .map((e) => e.id)[0]!
    correcoes.todas = [
      { ...base, id: '1', campo: 'genero', valor: { nome: 'art rock' } },
      {
        ...base,
        id: '2',
        campo: 'spotify',
        valor: { edicaoId: original, edicao: 'Original', url: NOVO },
      },
      {
        ...base,
        id: '3',
        campo: 'critica',
        valor: { fonte: 'Revista', url: 'https://r.com/ok', nota: '9/10' },
      },
    ]
    const usuario = abrirApp(`/album/${OK_COMPUTER}`, servico)
    expect(await screen.findByText('art rock')).toBeInTheDocument()
    expect(screen.getByText('Crítica de Revista')).toBeInTheDocument()
    expect(screen.queryByText('9/10')).toBeNull()
    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: 'Escutar no Spotify: OK Computer' }),
      ).toHaveAttribute('href', NOVO),
    )

    await usuario.click(screen.getByRole('button', sugerir))
    expect(
      await screen.findByRole('dialog', {
        name: 'Crie a conta para sugerir correções',
      }),
    ).toBeInTheDocument()
  })
})

describe('Escutar em qualquer streaming (decisão 0086)', () => {
  const escutar = () =>
    screen.findByRole('button', { name: 'Escutar OK Computer' })
  const lista = () => screen.findByRole('dialog', { name: /^Escutar OK/ })
  beforeEach(() => localStorage.removeItem('discoteca-ouvir'))

  it('a lista traz o Spotify, os três principais e os outros atrás de "Mais"', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await escutar())
    const nomes = within(await lista())
      .getAllByRole('link', { hidden: true })
      .map((l) => l.getAttribute('aria-label')?.replace(/,.*/, ''))
    expect(nomes.slice(0, 4)).toEqual([
      'Escutar no Spotify',
      'Escutar no Apple Music',
      'Escutar no Deezer',
      'Escutar no YouTube Music',
    ])
    expect(within(await lista()).getByText(/^Mais \d+:/)).toHaveTextContent(
      'Tidal',
    )
  })

  it('o botão passa a ser o do serviço usado, e a seta abre os outros', async () => {
    const usuario = abrirApp(`/album/${OK_COMPUTER}`)
    await usuario.click(await escutar())
    await usuario.click(
      within(await lista()).getByRole('link', { name: 'Escutar no Deezer' }),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      screen.getByRole('link', { name: 'Escutar no Deezer: OK Computer' }),
    ).toHaveTextContent('Escutar no Deezer')
    expect(localStorage.getItem('discoteca-ouvir')).toBe('Deezer')

    await usuario.click(
      screen.getByRole('button', {
        name: 'Escutar OK Computer em outro lugar',
      }),
    )
    expect(within(await lista()).getByText('No botão')).toBeInTheDocument()
  })

  it('sem o serviço lembrado neste disco, o botão volta a abrir a lista', async () => {
    localStorage.setItem('discoteca-ouvir', 'SoundCloud')
    abrirApp(`/album/${OK_COMPUTER}`)
    expect(await escutar()).toBeInTheDocument()
  })

  it('com um lugar só, espera a loja da Apple antes de mostrar o botão', async () => {
    let responder = () => {}
    const espera = new Promise<void>((pronto) => (responder = pronto))
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.json({
          'release-count': 1,
          releases: [
            {
              id: 'aaaaaaaa-0000-4000-8000-000000000001',
              title: 'OK Computer',
              status: 'Official',
              date: '1997-05-21',
              barcode: '724385522925',
              media: [{ format: 'Digital Media', 'track-count': 12 }],
              relations: [
                {
                  type: 'free streaming',
                  ended: false,
                  url: {
                    resource:
                      'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
                  },
                },
              ],
            },
          ],
        }),
      ),
      http.get('https://itunes.apple.com/lookup', async () => {
        await espera
        return HttpResponse.json({
          results: [
            {
              wrapperType: 'collection',
              collectionId: 1097861387,
              collectionName: 'OK Computer',
              artistId: 657515,
              artistName: 'Radiohead',
            },
          ],
        })
      }),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    // O link do Spotify já chegou: o cabeçalho oferece corrigi-lo.
    await maisOpcoes()
    expect(screen.getByText('Buscando onde escutar…')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Escutar no/ })).toBeNull()
    responder()
    expect(await escutar()).toBeInTheDocument()
  })

  it('sem link em lugar nenhum, acha na Apple pelo código de barras', async () => {
    const pedidos: Array<string | null> = []
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.json({
          'release-count': 1,
          releases: [
            {
              id: 'aaaaaaaa-0000-4000-8000-000000000001',
              title: 'OK Computer',
              status: 'Official',
              date: '1997-05-21',
              // Outro código: o do teste anterior pode chegar ao cache tarde.
              barcode: '724385522932',
              media: [{ format: 'CD', 'track-count': 12 }],
            },
          ],
        }),
      ),
      http.get('https://itunes.apple.com/lookup', ({ request }) => {
        pedidos.push(new URL(request.url).searchParams.get('upc'))
        return HttpResponse.json({
          results: [
            {
              wrapperType: 'collection',
              collectionId: 1097861387,
              collectionName: 'OK Computer',
              artistId: 657515,
              artistName: 'Radiohead',
            },
          ],
        })
      }),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    // Um lugar só: o botão vai direto, sem lista.
    expect(
      await screen.findByRole('link', {
        name: 'Escutar no Apple Music: OK Computer',
      }),
    ).toHaveAttribute('href', 'https://geo.music.apple.com/album/1097861387')
    expect(screen.queryByRole('button', { name: /^Escutar/ })).toBeNull()
    expect(pedidos).toEqual(['724385522932'])
  })
})

describe('Ficha e onde ouvir no Álbum (decisão 0064)', () => {
  const ficha = () => screen.findByRole('region', { name: 'Ficha' })

  it('a ficha traz gêneros, tags, a edição, a gravadora e os créditos', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    const bloco = within(await ficha())
    expect(await bloco.findByText('EMI')).toBeInTheDocument()
    expect(bloco.getByText('Gêneros').nextElementSibling).toHaveTextContent(
      'rock alternativo, art rock, rock, post-britpop',
    )
    // O gênero com página leva a ela (decisão 0067).
    expect(bloco.getByRole('link', { name: 'rock' })).toHaveAttribute(
      'href',
      '/genero/rock',
    )
    expect(bloco.getByText(/^atmosférico, frio/)).toBeInTheDocument()
    expect(bloco.getByText('CD, Japão, 21 mai 1997')).toBeInTheDocument()
    expect(bloco.getByRole('link', { name: 'Nigel Godrich' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/artista\/[0-9a-f-]{36}$/),
    )
  })

  it('o gênero da comunidade vale no lugar dos do MusicBrainz', async () => {
    const { servico, correcoes } = contaFalsa()
    correcoes.todas = [
      {
        id: '1',
        albumId: OK_COMPUTER,
        retrato: { titulo: 'OK Computer', artista: 'Radiohead' },
        prova: 'https://exemplo.com/a',
        estado: 'aceita',
        criadaEm: '2026-12-20T10:00:00.000Z',
        minha: false,
        campo: 'genero',
        valor: { nome: 'space rock' },
      },
    ]
    abrirApp(`/album/${OK_COMPUTER}`, servico)
    const bloco = within(await ficha())
    expect(await bloco.findByText('space rock')).toBeInTheDocument()
    expect(await bloco.findByText('EMI')).toBeInTheDocument()
    expect(bloco.queryByText(/post-britpop/)).toBeNull()
  })

  it('sem dados no MusicBrainz, a ficha diz isso', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        HttpResponse.json({
          ...albumOkComputer,
          genres: [],
          tags: [],
          relations: [],
        }),
      ),
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.json({ 'release-count': 0, releases: [] }),
      ),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    expect(
      await within(await ficha()).findByText(
        'A Discoteca não tem a ficha deste disco.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Outros lugares para ouvir')).toBeNull()
  })

  it('sem resposta, a ficha não diz que a Discoteca não tem', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.json({}, { status: 400 }),
      ),
      http.get('https://musicbrainz.org/ws/2/release-group/:id', () =>
        HttpResponse.json({ ...albumOkComputer, genres: [], tags: [] }),
      ),
    )
    abrirApp(`/album/${OK_COMPUTER}`)
    expect(
      await within(await ficha()).findByText(
        'A Discoteca não conseguiu buscar a ficha agora.',
      ),
    ).toBeInTheDocument()
  })

  it('a lista dos outros streamings tem o link direto e não traz o Spotify', async () => {
    abrirApp(`/album/${OK_COMPUTER}`)
    const lista = within(
      await screen.findByRole('region', { name: 'Outros lugares para ouvir' }),
    )
    expect(
      lista.getByRole('link', { name: 'Ouvir OK Computer no Deezer' }),
    ).toHaveAttribute(
      'href',
      expect.stringMatching(/^https:\/\/www\.deezer\.com\/album\/\d+$/),
    )
    expect(lista.queryByRole('link', { name: /Spotify/ })).toBeNull()
  })
})
