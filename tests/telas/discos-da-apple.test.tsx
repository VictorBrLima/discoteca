// Os discos da Apple para quem não tem nenhum no MusicBrainz, e a mensagem de
// primeira visita (decisão 0080).
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { criarApple } from '../../src/api/apple'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { comLoja } from '../../src/api/comLoja'
import { criarIndice } from '../../src/api/indice'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import { App } from '../../src/App'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { idDaLoja } from '../../src/dominio/loja'
import { criarRoteador } from '../../src/rotas'
import { irPara, rotaAtual } from '../endereco'
import artistas from '../fixtures/apple/artistas-alberto-salgado.json'
import discos from '../fixtures/apple/discos-alberto-salgado.json'
import tutorial from '../fixtures/apple/disco-tutorial-de-ebo.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'

const ALBERTO = '68b2a83f-6a7c-4a90-bee8-028784ab59c9'
const EBO = idDaLoja('disco', 1760245004)
const NO_MB = '11111111-1111-4111-8111-111111111111'
const MB = 'https://musicbrainz.org/ws/2'

let cache: Cache
let banco: BancoDoUsuario
let noMB: object[]
/** Solta a resposta da discografia do MusicBrainz. */
let soltar: () => void
let espera: Promise<void>

beforeEach(() => {
  cache = new Cache(`teste-apple-${crypto.randomUUID()}`)
  banco = new BancoDoUsuario(`teste-apple-usuario-${crypto.randomUUID()}`)
  noMB = []
  espera = Promise.resolve()
  servidor.use(
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get(`${MB}/artist`, () =>
      HttpResponse.json({
        artists: [{ id: ALBERTO, name: 'Alberto Salgado', score: 100 }],
      }),
    ),
    http.get(`${MB}/artist/:id`, () =>
      HttpResponse.json({
        id: ALBERTO,
        name: 'Alberto Salgado',
        country: 'BR',
        type: 'Person',
      }),
    ),
    http.get(`${MB}/release-group/:id`, () =>
      HttpResponse.json({
        id: NO_MB,
        title: 'Tutorial de Ebó',
        'primary-type': 'Album',
        'artist-credit': [
          {
            name: 'Alberto Salgado',
            artist: { id: ALBERTO, name: 'Alberto Salgado' },
          },
        ],
      }),
    ),
    http.get(`${MB}/release`, () =>
      HttpResponse.json({ 'release-count': 0, releases: [] }),
    ),
    http.get(`${MB}/release-group`, async () => {
      await espera
      return HttpResponse.json({
        'release-group-count': noMB.length,
        'release-groups': noMB,
      })
    }),
    http.get('https://itunes.apple.com/search', () =>
      HttpResponse.json(artistas),
    ),
    http.get('https://itunes.apple.com/lookup', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('entity') === 'song'
          ? tutorial
          : discos,
      ),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    http.get('https://www.wikidata.org/w/api.php', () =>
      HttpResponse.json({ entities: {} }),
    ),
    http.get('https://api.listenbrainz.org/*', () => HttpResponse.json([])),
    http.post('https://api.listenbrainz.org/*', () => HttpResponse.json([])),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrirApp(caminho: string, aindaNaoTem = false) {
  irPara(caminho)
  const cliente = criarCliente({ cache, filas: {}, esperaBaseMs: 0 })
  const apple = criarApple(cliente, cache)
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
        musicbrainz: comLoja(criarMusicBrainz(cliente), apple),
        apple,
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
        catalogo: {
          buscar: async () => [],
          aindaNaoTem: async () => aindaNaoTem,
        },
      }}
    />,
  )
  return userEvent.setup()
}

it('o artista sem discos no MusicBrainz mostra os da Apple, com o selo e as capas', async () => {
  const usuario = abrirApp(`/artista/${ALBERTO}`)
  const ebo = await screen.findByRole('link', { name: /^Tutorial de Ebó/ })
  expect(
    screen.getByRole('link', { name: 'Ouvir no Apple Music: Alberto Salgado' }),
  ).toHaveAttribute(
    'href',
    expect.stringMatching(/^https:\/\/geo\.music\.apple\.com\/artist\/\d+$/),
  )
  await waitFor(() =>
    expect(ebo.querySelector('img')?.getAttribute('src')).toMatch(
      /mzstatic\.com.*\/250x250bb\.jpg$/,
    ),
  )
  await usuario.click(ebo)
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Tutorial de Ebó' }),
  ).toBeVisible()
  expect(
    await screen.findByRole('link', {
      name: 'Ouvir no Apple Music: Tutorial de Ebó',
    }),
  ).toHaveAttribute('href', 'https://geo.music.apple.com/album/1760245004')
  const faixas = await screen.findByRole('region', { name: 'Faixas' })
  await waitFor(() =>
    expect(within(faixas).getAllByRole('listitem')).toHaveLength(10),
  )
})

it('longe do selo, a capa da Apple é a gerada', async () => {
  await criarRegistro(banco).darNota(
    {
      albumId: EBO,
      titulo: 'Tutorial de Ebó',
      artista: 'Alberto Salgado',
      artistaId: ALBERTO,
      ano: 2024,
    },
    4,
  )
  abrirApp('/biblioteca')
  expect((await screen.findAllByText('Tutorial de Ebó'))[0]).toBeVisible()
  expect(document.querySelector('img[src*="mzstatic"]')).toBeNull()
})

it('o disco que entrou no MusicBrainz leva a página e a nota para lá', async () => {
  await criarRegistro(banco).darNota(
    {
      albumId: EBO,
      titulo: 'Tutorial de Ebó',
      artista: 'Alberto Salgado',
      artistaId: ALBERTO,
      ano: 2024,
    },
    4,
  )
  noMB = [{ id: NO_MB, title: 'Tutorial de Ebó', 'primary-type': 'Album' }]
  abrirApp(`/album/${EBO}`)
  await waitFor(() => expect(rotaAtual()).toBe(`/album/${NO_MB}`))
  expect(await banco.biblioteca.get(NO_MB)).toMatchObject({ nota: 4 })
  expect(await banco.biblioteca.get(EBO)).toBeUndefined()
})

it('na primeira visita a espera diz isso, e some quando os discos chegam', async () => {
  espera = new Promise((r) => (soltar = r))
  abrirApp(`/artista/${ALBERTO}`, true)
  const frase = 'Você é a primeira pessoa a abrir este artista na Discoteca.'
  expect(
    await screen.findByText(frase, {}, { timeout: 3000 }),
  ).toBeInTheDocument()
  soltar()
  expect(
    await screen.findByRole('link', { name: /^Tutorial de Ebó/ }),
  ).toBeVisible()
  expect(screen.queryByText(frase)).toBeNull()
})

it('num artista que já está guardado, a espera não fala em primeira visita', async () => {
  espera = new Promise((r) => (soltar = r))
  abrirApp(`/artista/${ALBERTO}`)
  await screen.findByText('Carregando os discos…', {
    selector: '[role=status]',
  })
  await new Promise((r) => setTimeout(r, 800))
  expect(screen.queryByText(/primeira pessoa/)).toBeNull()
  soltar()
})
