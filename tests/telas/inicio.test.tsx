import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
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
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { hojeLocal } from '../../src/dominio/registro'
import { criarRoteador } from '../../src/rotas'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import emAltaAlbuns from '../fixtures/listenbrainz/em-alta-albuns.json'
import parecidosRadiohead from '../fixtures/listenbrainz/parecidos-radiohead.json'
import albumOkComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import buscaOkComputer from '../fixtures/musicbrainz/busca-album-ok-computer.json'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import { servidor } from '../msw/servidor'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ANA, contaFalsa } from './contaFalsa'
import { irPara } from '../endereco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const DISCOS = discosDaDiscografia(gruposDaRadiohead)
const ESTUDIO = DISCOS.filter((d) => d.tipo === 'estudio')
const OK_COMPUTER = ESTUDIO[2].id

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  // Quem já usa o Spotify: o botão vai direto a ele (decisão 0086).
  localStorage.setItem('discoteca-ouvir', 'Spotify')
  // Um por teste: a resposta que chega depois do fim não vaza para o seguinte.
  cache = new Cache(`teste-inicio-${crypto.randomUUID()}`)
  banco = new BancoDoUsuario(`teste-inicio-usuario-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/release', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('release-group') === OK_COMPUTER
          ? edicoesOkComputer
          : { 'release-count': 0, releases: [] },
      ),
    ),
    http.get('https://musicbrainz.org/ws/2/artist', () =>
      HttpResponse.json({ count: 0, artists: [] }),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', () =>
      HttpResponse.json({ count: 0, 'release-groups': [] }),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    // A coluna e as recomendações do Início (F1-16).
    http.get(new URL('/dados/em-alta.json', location.href).href, () =>
      HttpResponse.json(EM_ALTA),
    ),
    http.get('https://labs.api.listenbrainz.org/similar-artists/json', () =>
      HttpResponse.json(parecidosRadiohead),
    ),
    http.post('https://api.listenbrainz.org/1/popularity/release-group', () =>
      HttpResponse.json([]),
    ),
  )
})
afterEach(async () => {
  localStorage.removeItem('discoteca-ouvir')
  await cache.apagarTudo()
  await banco.delete()
})

/** O Em alta do dia: os dois primeiros são do mesmo artista. */
const EM_ALTA = {
  geradoEm: '2026-12-22T09:00:00.000Z',
  paises: [
    {
      codigo: 'br',
      nome: 'Brasil',
      albuns: Array.from({ length: 12 }, (_, i) => i + 1).map((n) => ({
        posicao: n,
        albumId: `em-alta-${n}`,
        titulo: `Disco ${n}`,
        artista: `Artista ${n}`,
        artistaId: `artista-${Math.max(2, n)}`,
      })),
    },
  ],
}

/** As fotos por artista e os discos ([artista, disco, título]) do Wikidata. */
function responderWikidata({
  fotos = {},
  discos = [],
}: {
  fotos?: Record<string, string>
  discos?: [string, string, string][]
}) {
  servidor.use(
    http.get('https://query.wikidata.org/sparql', ({ request }) => {
      const consulta = new URL(request.url).searchParams.get('query') ?? ''
      const bindings = consulta.includes('wd:Q482994')
        ? discos.map(([artista, disco, titulo]) => ({
            artista: { value: artista },
            disco: { value: disco },
            titulo: { value: titulo },
          }))
        : Object.entries(fotos)
            .filter(([id]) => consulta.includes(id))
            .map(([id, arquivo]) => ({
              mbid: { value: id },
              foto: {
                value: `http://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arquivo)}`,
              },
            }))
      return HttpResponse.json({ results: { bindings } })
    }),
  )
}

function abrir(hash = '/', conta?: ServicoDeConta) {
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
        indice: criarIndice({ cliente, cache, arquivo: null, base: '/' }),
        apple: criarApple(cliente, cache),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
      conta={conta}
    />,
  )
  return userEvent.setup()
}

/** Uma jornada de um disco só, com o nome do disco no do artista. */
const comecarOutra = (artista: string) =>
  registro.comecarJornada({
    artistaId: `id-${artista}`,
    nome: artista,
    modo: 'essencial',
    discos: [
      {
        id: `disco-${artista}`,
        titulo: `Disco de ${artista}`,
        data: '1990',
        tipo: 'estudio',
      },
    ],
  })
const comecarRadiohead = () =>
  registro.comecarJornada({
    artistaId: RADIOHEAD,
    nome: 'Radiohead',
    modo: 'essencial',
    discos: DISCOS,
  })
const ouvir = async (ids: string[]) => {
  for (const albumId of ids)
    await registro.registrarEscuta(
      {
        albumId,
        titulo: albumId,
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: null,
      },
      { data: '2026-12-01' },
    )
}
/** As seções do Início, na ordem da tela, pelo primeiro título de cada uma. */
const nomesDasSecoes = async () => {
  await screen.findByRole('region', { name: 'Em alta' })
  // As trilhas leem o banco e podem chegar depois das outras.
  await screen.findByRole('region', { name: 'Trilhas de gênero' })
  return screen
    .getAllByRole('region')
    .map((r) => within(r).getAllByRole('heading')[0].textContent)
}
const lista = async () =>
  within(await screen.findByRole('region', { name: 'Continue sua jornada' }))
/** O nome de cada artista, na ordem dos cards. */
const artistas = async () =>
  (await lista())
    .getAllByRole('listitem')
    .map((li) => within(li).getAllByRole('link')[0].textContent)

describe('Continue sua jornada (história 80)', () => {
  it('mostra o próximo disco, a posição e os links para o artista, o disco e o Spotify', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
    abrir()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Continue sua jornada',
      }),
    ).toBeInTheDocument()
    const card = within((await lista()).getByRole('listitem'))
    expect(card.getByRole('link', { name: 'Radiohead' })).toHaveAttribute(
      'href',
      `/artista/${RADIOHEAD}`,
    )
    expect(card.getByRole('link', { name: 'OK Computer' })).toHaveAttribute(
      'href',
      `/album/${OK_COMPUTER}`,
    )
    expect(card.getByText('1997 · Disco 3 de 9')).toBeInTheDocument()
    expect(
      await card.findByRole('link', {
        name: 'Escutar no Spotify: OK Computer',
      }),
    ).toHaveAttribute(
      'href',
      'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
    )
  })

  describe('a edição e o link escolhidos no álbum (decisão 0024)', () => {
    const retrato = {
      albumId: OK_COMPUTER,
      titulo: 'OK Computer',
      artista: 'Radiohead',
      artistaId: RADIOHEAD,
      ano: 1997,
    }
    const ORIGINAL = '1834eae1-741b-3c03-9ca5-0df3decb43ea'
    const OKNOTOK = 'd7881c68-914a-4da3-8a7d-be89f0201307'
    const colar = (edicaoId: string) =>
      registro.colarLink(
        { albumId: OK_COMPUTER, edicaoId, equivalentes: [edicaoId] },
        'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC',
      )
    async function linkDoCard() {
      await comecarRadiohead()
      await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
      abrir()
      const link = await (
        await lista()
      ).findByRole('link', { name: 'Escutar no Spotify: OK Computer' })
      return link.getAttribute('href')
    }

    it('o botão abre a edição preferida', async () => {
      await registro.preferirEdicao(retrato, OKNOTOK)
      expect(await linkDoCard()).toBe(
        'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ',
      )
    })

    it('o link colado vence o do MusicBrainz', async () => {
      await colar(ORIGINAL)
      expect(await linkDoCard()).toBe(
        'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC',
      )
    })

    it('o link colado em outra edição não muda o botão', async () => {
      await colar(OKNOTOK)
      expect(await linkDoCard()).toBe(
        'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
      )
    })

    it('a edição preferida sem link diz isso, sem abrir outra', async () => {
      const miniDisc = edicoesOkComputer.releases.find(
        (e) => e.media[0].format === 'MiniDisc',
      )!
      await registro.preferirEdicao(retrato, miniDisc.id)
      await comecarRadiohead()
      await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
      abrir()
      const card = await lista()
      expect(
        await card.findByText(
          'A edição que você escolheu não tem link para escutar.',
        ),
      ).toBeInTheDocument()
      expect(card.queryByRole('link', { name: /Spotify/ })).toBeNull()
    })
  })

  it('o serviço escolhido na lista passa a ser o do botão (decisão 0091)', async () => {
    localStorage.removeItem('discoteca-ouvir')
    await comecarRadiohead()
    await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
    abrir()
    const card = await lista()
    fireEvent.click(
      await card.findByRole('button', { name: 'Escutar OK Computer' }),
    )
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Escutar OK Computer' }),
      ).getByRole('link', { name: 'Escutar no Deezer' }),
    )
    expect(
      card.getByRole('link', { name: 'Escutar no Deezer: OK Computer' }),
    ).toBeInTheDocument()
    expect(localStorage.getItem('discoteca-ouvir')).toBe('Deezer')
  })

  it('só procura na loja da Apple o disco que chegou à tela (decisão 0091)', async () => {
    let chegar = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(aoMudar: (entradas: object[]) => void) {
          chegar = () => aoMudar([{ isIntersecting: true }])
        }
        observe() {}
        disconnect() {}
      },
    )
    let pedidos = 0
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
              media: [{ format: 'CD', 'track-count': 12 }],
            },
          ],
        }),
      ),
      http.get('https://itunes.apple.com/lookup', () => {
        pedidos++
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
    try {
      await comecarRadiohead()
      await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
      abrir()
      const card = await lista()
      await card.findByText('Buscando onde escutar…')
      await new Promise((pronto) => setTimeout(pronto, 300))
      expect(pedidos).toBe(0)
      act(() => chegar())
      expect(
        await card.findByRole('link', {
          name: 'Escutar no Apple Music: OK Computer',
        }),
      ).toBeInTheDocument()
      expect(pedidos).toBe(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('sem jornada, explica o ritual', async () => {
    abrir()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Continue sua jornada' }),
    ).not.toBeInTheDocument()
  })

  it('a jornada completa sai da lista (decisão 0021)', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Pixies')
    abrir()
    expect(await artistas()).toEqual(['Pixies'])
  })

  it('a completa fica numa lista abaixo, com link para a aba Jornada', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Pixies')
    abrir()
    const completas = within(
      await screen.findByRole('region', { name: 'Jornada completa' }),
    )
    expect(completas.getAllByRole('listitem')).toHaveLength(1)
    expect(completas.getByRole('heading', { level: 2 })).toBeInTheDocument()
    expect(completas.getByRole('link', { name: 'Radiohead' })).toHaveAttribute(
      'href',
      `/artista/${RADIOHEAD}/jornada`,
    )
    expect(
      completas.getByText('Essencial · 9 de 9 ouvidos'),
    ).toBeInTheDocument()
  })

  it('só com completas, elas são o título, com o convite para outro artista', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Pixies')
    await ouvir(['disco-Pixies'])
    const usuario = abrir()
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Jornadas completas',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Disco por disco')).not.toBeInTheDocument()

    await usuario.click(
      screen.getByRole('button', { name: 'Buscar um artista' }),
    )
    expect(
      screen.getByRole('combobox', {
        name: 'Buscar artistas, álbuns e músicas',
      }),
    ).toHaveFocus()
  })

  it('a mexida por último vem primeiro, todas no carrossel, sem botão para mostrar mais', async () => {
    for (const nome of ['A', 'B', 'C', 'D']) {
      await comecarOutra(nome)
      // A ordem sai da hora da gravação, em milissegundos.
      await new Promise((r) => setTimeout(r, 3))
    }
    abrir()
    expect(await artistas()).toEqual(['D', 'C', 'B', 'A'])
    expect(
      screen.queryByRole('button', { name: /^Mostrar as/ }),
    ).not.toBeInTheDocument()
  })

  it('ao voltar ao Início, o foco vai para o título', async () => {
    await comecarOutra('Pixies')
    const usuario = abrir('/endereco-que-nao-existe')
    await usuario.click(
      await screen.findByRole('link', { name: 'Voltar ao Início' }),
    )
    const titulo = await screen.findByRole('heading', {
      level: 1,
      name: 'Continue sua jornada',
    })
    await waitFor(() => expect(titulo).toHaveFocus())
  })
})

describe('Quero ouvir (história 79, decisão 0026)', () => {
  const disco = (titulo: string, artista = 'Pixies') => ({
    albumId: `disco-${titulo}`,
    titulo,
    artista,
    artistaId: `id-${artista}`,
    ano: 1989,
  })
  // A ordem sai da hora da gravação, em milissegundos.
  const umInstante = () => new Promise((r) => setTimeout(r, 3))
  const queroDiscos = async (...titulos: string[]) => {
    for (const titulo of titulos) {
      await registro.definirSituacao(disco(titulo), 'quero-ouvir')
      await umInstante()
    }
  }
  const fileira = async (name = 'Quero ouvir') =>
    within(await screen.findByRole('region', { name }))
  const nomes = async () =>
    (await fileira()).getAllByRole('link').map((link) => link.textContent)

  it('os discos em Quero ouvir e os artistas em Quero conhecer, o mexido por último primeiro', async () => {
    await queroDiscos('Doolittle')
    await registro.alternarArtistaQueroOuvir('id-Björk', 'Björk')
    await umInstante()
    await registro.alternarArtistaQueroOuvir('id-Air', 'Air')
    await queroDiscos('Bossanova')
    abrir()
    const discos = (await fileira()).getAllByRole('link')
    expect(discos).toHaveLength(2)
    expect(discos[0]).toHaveAccessibleName('Bossanova Pixies · 1989')
    expect(discos[1]).toHaveAccessibleName('Doolittle Pixies · 1989')
    expect(discos[0]).toHaveAttribute('href', '/album/disco-Bossanova')
    // O nome acessível: as iniciais no círculo do artista são decorativas.
    const artistas = (await fileira('Quero conhecer')).getAllByRole('link')
    expect(artistas).toHaveLength(2)
    expect(artistas[0]).toHaveAccessibleName('Air Artista')
    expect(artistas[1]).toHaveAccessibleName('Björk Artista')
    expect(artistas[1]).toHaveAttribute('href', '/artista/id-Björk')
  })

  it('Quero conhecer mostra a foto de cada artista; sem ela, as iniciais', async () => {
    responderWikidata({ fotos: { 'id-Björk': 'Björk em 2015.jpg' } })
    await registro.alternarArtistaQueroOuvir('id-Björk', 'Björk')
    await registro.alternarArtistaQueroOuvir('id-Air', 'Air')
    abrir()
    const links = await fileira('Quero conhecer')
    const imagem = (nome: string) =>
      links.getByRole('link', { name: `${nome} Artista` }).querySelector('img')
    await waitFor(() =>
      expect(imagem('Björk')?.src).toContain(
        encodeURIComponent('Björk em 2015.jpg'),
      ),
    )
    expect(imagem('Air')).toBeNull()
    // A foto que não carrega dá lugar às iniciais.
    fireEvent.error(imagem('Björk')!)
    expect(imagem('Björk')).toBeNull()
  })

  it('só com artistas, a fileira dos discos não aparece', async () => {
    await registro.alternarArtistaQueroOuvir('id-Björk', 'Björk')
    abrir()
    await fileira('Quero conhecer')
    expect(
      screen.queryByRole('region', { name: 'Quero ouvir' }),
    ).not.toBeInTheDocument()
  })

  it('todos no carrossel, sem botão para mostrar mais', async () => {
    await queroDiscos('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H')
    abrir()
    expect(await nomes()).toHaveLength(8)
    expect(
      (await fileira()).queryByRole('button', { name: /^Mostrar/ }),
    ).not.toBeInTheDocument()
  })

  it('o disco sai da fileira quando é ouvido, e ela some quando fica vazia', async () => {
    await queroDiscos('Doolittle')
    abrir()
    expect(await nomes()).toHaveLength(1)
    await registro.registrarEscuta(disco('Doolittle'), { data: '2026-12-01' })
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Quero ouvir' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('com jornadas, fica entre as em andamento e as completas', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Air')
    await queroDiscos('Doolittle')
    abrir()
    await fileira()
    expect(await nomesDasSecoes()).toEqual([
      'Continue sua jornada',
      'Quero ouvir',
      'Recomendados para você',
      'Trilhas de gênero',
      'Jornada completa',
      'Em alta',
      'Lançamentos dos seus artistas',
    ])
  })

  it('sem jornada, vem antes dos passos do ritual', async () => {
    await queroDiscos('Doolittle')
    abrir()
    const titulo = (await fileira()).getByRole('heading', { level: 2 })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
    expect(
      titulo.compareDocumentPosition(
        screen.getByRole('heading', { name: 'Escolha um artista' }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('só com jornadas completas, vem depois delas', async () => {
    await comecarOutra('Air')
    await ouvir(['disco-Air'])
    await queroDiscos('Doolittle')
    abrir()
    await fileira()
    expect(await nomesDasSecoes()).toEqual([
      'Jornada completa',
      'Quero ouvir',
      'Recomendados para você',
      'Trilhas de gênero',
      'Em alta',
      'Lançamentos dos seus artistas',
    ])
  })
})

describe('Início em duas colunas (F1-16, decisão 0032)', () => {
  const comResenha = () =>
    registro.registrarEscuta(
      {
        albumId: OK_COMPUTER,
        titulo: 'OK Computer',
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: 1997,
      },
      { data: '2026-12-01', nota: 5, resenha: 'Volto a ele todo ano.' },
    )

  it('lembra o que a pessoa ouviu neste dia, em outro ano', async () => {
    // Quatro anos atrás também existe em 29 de fevereiro.
    const hoje = hojeLocal(new Date())
    const data = `${Number(hoje.slice(0, 4)) - 4}${hoje.slice(4)}`
    await registro.registrarEscuta(
      {
        albumId: 'a1',
        titulo: 'Kid A',
        artista: 'Radiohead',
        artistaId: 'r1',
        ano: 2000,
      },
      { data },
    )
    abrir()
    const bloco = within(
      await screen.findByRole('region', { name: 'Neste dia' }),
    )
    expect(bloco.getByRole('link', { name: 'Kid A' })).toBeInTheDocument()
    expect(bloco.getByText('Você ouviu há 4 anos')).toBeInTheDocument()
  })

  it('sem jornada, com escutas: sua discoteca, resenhas, recomendações e a coluna', async () => {
    await comResenha()
    abrir()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sua discoteca' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Escolha um artista' }),
    ).toBeNull()
    const resenhas = within(
      screen.getByRole('region', { name: 'Suas últimas resenhas' }),
    )
    expect(resenhas.getByText('Volto a ele todo ano.')).toBeInTheDocument()
    const recomendados = within(
      screen.getByRole('region', { name: 'Recomendados para você' }),
    )
    expect(
      await recomendados.findByRole('link', { name: 'Nirvana' }),
    ).toHaveAttribute('href', '/artista/5b11f4ce-a62d-471e-81fc-a69a8278c7da')
    expect(
      recomendados.getAllByText('Porque você ouviu Radiohead'),
    ).toHaveLength(6)
    const emAlta = within(screen.getByRole('region', { name: 'Em alta' }))
    // Dez discos, sem o segundo do mesmo artista, numerados sem pular.
    expect(
      (await emAlta.findAllByRole('listitem')).map((li) => li.textContent),
    ).toEqual([
      '1Disco 1Artista 1',
      '2Disco 3Artista 3',
      '3Disco 4Artista 4',
      '4Disco 5Artista 5',
      '5Disco 6Artista 6',
      '6Disco 7Artista 7',
      '7Disco 8Artista 8',
      '8Disco 9Artista 9',
      '9Disco 10Artista 10',
      '10Disco 11Artista 11',
    ])
  })

  it('Em alta: o Mundo troca a lista, com a fonte dela', async () => {
    servidor.use(
      http.get(
        'https://api.listenbrainz.org/1/stats/sitewide/release-groups',
        () => HttpResponse.json(emAltaAlbuns),
      ),
    )
    await comResenha()
    abrir()
    const emAlta = within(
      await screen.findByRole('region', { name: 'Em alta' }),
    )
    expect(emAlta.getByRole('button', { name: 'Brasil' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(emAlta.getByText(/na Apple Music/)).toBeInTheDocument()
    await userEvent.click(emAlta.getByRole('button', { name: 'Mundo' }))
    expect(
      emAlta
        .getAllByRole('button', { pressed: true })
        .map((b) => b.textContent),
    ).toEqual(['Mundo'])
    expect(await emAlta.findAllByText('BTS')).toHaveLength(1)
    expect(emAlta.getAllByRole('listitem')[0]).toHaveTextContent(/^1/)
    expect(emAlta.getByText(/por quem usa o ListenBrainz/)).toBeInTheDocument()
  })

  it('recomendados: o disco mais ouvido de cada artista; sem disco, a foto dele', async () => {
    const NIRVANA = '5b11f4ce-a62d-471e-81fc-a69a8278c7da'
    const segundo = parecidosRadiohead.find((a) => a.artist_mbid !== NIRVANA)!
    responderWikidata({
      discos: [
        [NIRVANA, 'bleach', 'Bleach'],
        [NIRVANA, 'nevermind', 'Nevermind (álbum)'],
      ],
      fotos: { [segundo.artist_mbid]: 'Outro artista.jpg' },
    })
    servidor.use(
      http.post('https://api.listenbrainz.org/1/popularity/release-group', () =>
        HttpResponse.json([
          { release_group_mbid: 'bleach', total_listen_count: 10 },
          { release_group_mbid: 'nevermind', total_listen_count: 90 },
        ]),
      ),
    )
    await comResenha()
    abrir()
    const bloco = within(
      await screen.findByRole('region', { name: 'Recomendados para você' }),
    )
    expect(
      await bloco.findByRole('link', { name: 'Nevermind' }),
    ).toHaveAttribute('href', '/album/nevermind')
    const outro = bloco.getByRole('link', { name: segundo.name }).closest('li')!
    await waitFor(() =>
      expect(outro.querySelector('img')?.src).toContain('Outro%20artista.jpg'),
    )
  })

  it('o Registrar fica no topo, sem outro no corpo do Início', async () => {
    await comResenha()
    await comecarRadiohead()
    abrir()
    await screen.findByRole('region', { name: 'Continue sua jornada' })
    expect(screen.getAllByRole('button', { name: /^Registrar/ })).toEqual([
      within(screen.getByRole('navigation', { name: 'Principal' })).getByRole(
        'button',
        { name: 'Registrar' },
      ),
    ])
  })

  it('o Registrar do topo acha o disco e abre o registro de escuta', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group', () =>
        HttpResponse.json(buscaOkComputer),
      ),
      http.get(
        `https://musicbrainz.org/ws/2/release-group/${OK_COMPUTER}`,
        () => HttpResponse.json(albumOkComputer),
      ),
    )
    await comResenha()
    const usuario = abrir()
    await usuario.click(
      await screen.findByRole('button', { name: 'Registrar' }),
    )
    await usuario.type(
      screen.getByLabelText('Qual disco você ouviu?'),
      'ok computer',
    )
    await usuario.click(
      await screen.findByRole('button', { name: /^OK Computer/ }),
    )
    const dialogo = await screen.findByRole('dialog', {
      name: 'Registrar reescuta',
    })
    expect(dialogo).toHaveAccessibleDescription('OK Computer Radiohead · 1997')
  })

  it('no topo, Registrar sugere o disco da vez, e Trocar volta à escolha', async () => {
    await comecarRadiohead()
    const usuario = abrir()
    await screen.findByRole('region', { name: 'Continue sua jornada' })
    const topo = screen.getByRole('navigation', { name: 'Principal' })
    await usuario.click(within(topo).getByRole('button', { name: 'Registrar' }))
    const escolha = await screen.findByRole('dialog')
    expect(within(escolha).getByRole('searchbox')).toHaveFocus()
    await usuario.click(
      await within(escolha).findByRole('button', {
        name: /Próximo da jornada · Radiohead/,
      }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Trocar disco' }),
    )
    expect(
      await screen.findByRole('searchbox', { name: 'Qual disco você ouviu?' }),
    ).toBeInTheDocument()
  })

  it('sem nada registrado, continua o ritual, sem a coluna', async () => {
    abrir()
    await screen.findByRole('heading', { name: 'Disco por disco' })
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})

describe('busca com jornada', () => {
  it('acha o artista da jornada que não está no índice', async () => {
    await comecarOutra('Banda do Bairro')
    const usuario = abrir()
    await usuario.type(
      screen.getByRole('combobox', {
        name: 'Buscar artistas, álbuns e músicas',
      }),
      'bairro',
    )
    expect(
      await screen.findByRole('option', { name: /Banda do Bairro/ }),
    ).toBeInTheDocument()
  })
})

describe('Comunidade no Início (Fase 9)', () => {
  it('as publicações de quem você segue e as curtidas novas', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const comunidade = new ComunidadeFalsa(ANA.id)
    const bia = { id: 'conta-bia', arroba: 'bia', nome: 'Bia Lima' }
    comunidade.perfis.push(bia)
    comunidade.sigo.add(bia.id)
    comunidade.publicacoes.push({
      id: 'p-lista',
      tipo: 'lista',
      autor: bia,
      publicadaEm: '2026-12-20T10:00:00.000Z',
      curtidas: 0,
      curti: false,
      nome: 'Para a estrada',
      itens: [],
    })
    comunidade.curtidas = [
      {
        publicacaoId: 'p-minha',
        quem: bia,
        titulo: 'OK Computer',
        tipo: 'resenha',
        em: '2026-12-21T10:00:00.000Z',
      },
    ]
    await registro.registrarEscuta(
      {
        albumId: 'a1',
        titulo: 'Kid A',
        artista: 'Radiohead',
        artistaId: 'r1',
        ano: 2000,
      },
      { data: '2026-12-01' },
    )
    abrir('/', contaFalsa(ANA, comunidade).servico)
    const bloco = await screen.findByRole('region', { name: /^Comunidade/ })
    expect(
      await within(bloco).findByRole('link', { name: 'Para a estrada' }),
    ).toHaveAttribute('href', '/comunidade/p-lista')
    expect(
      await within(bloco).findByRole('link', { name: '1 aviso novo' }),
    ).toHaveAttribute('href', '/comunidade?aba=avisos')
  })

  it('sem conta, o bloco não aparece', async () => {
    abrir('/')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('region', { name: /^Comunidade/ })).toBeNull()
  })
})
