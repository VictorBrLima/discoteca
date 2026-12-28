import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { criarApple } from '../../src/api/apple'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { comLoja } from '../../src/api/comLoja'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { idDaLoja } from '../../src/dominio/loja'
import artistas from '../fixtures/apple/artistas-alberto-salgado.json'
import discos from '../fixtures/apple/discos-alberto-salgado.json'
import tutorial from '../fixtures/apple/disco-tutorial-de-ebo.json'
import { servidor } from '../msw/servidor'

const ALBERTO = '68b2a83f-6a7c-4a90-bee8-028784ab59c9'
const EBO = idDaLoja('disco', 1760245004)
const MB = 'https://musicbrainz.org/ws/2'
const APPLE = 'https://itunes.apple.com'

let cache: Cache
let pedidos: string[]
/** Os discos que o MusicBrainz tem do artista. */
let noMB: object[]
/** A demora do MusicBrainz nos discos. */
let demora: number

beforeEach(() => {
  cache = new Cache(`teste-loja-${crypto.randomUUID()}`)
  pedidos = []
  noMB = []
  demora = 0
  const alberto = { id: ALBERTO, name: 'Alberto Salgado', score: 100 }
  servidor.use(
    http.get(`${MB}/artist/:id`, () => HttpResponse.json(alberto)),
    http.get(`${MB}/artist`, () => {
      pedidos.push('mb busca')
      return HttpResponse.json({ count: 1, artists: [alberto] })
    }),
    http.get(`${MB}/release-group`, async () => {
      await new Promise((r) => setTimeout(r, demora))
      return HttpResponse.json({
        'release-group-count': noMB.length,
        'release-groups': noMB,
      })
    }),
    http.get(`${APPLE}/search`, () => {
      pedidos.push('search')
      return HttpResponse.json(artistas)
    }),
    http.get(`${APPLE}/lookup`, ({ request }) => {
      const url = new URL(request.url)
      pedidos.push(`lookup ${url.searchParams.get('entity') ?? 'perfil'}`)
      if (!url.searchParams.has('entity'))
        return HttpResponse.json({ results: artistas.results.slice(0, 1) })
      if (url.searchParams.get('entity') === 'song')
        return HttpResponse.json(
          url.searchParams.get('id') === '1760245004'
            ? tutorial
            : { resultCount: 0, results: [] },
        )
      return HttpResponse.json(discos)
    }),
  )
})
afterEach(() => cache.apagarTudo())

function fontes(vantagemMs?: number) {
  const cliente = criarCliente({ cache, filas: {}, esperaBaseMs: 0 })
  const apple = criarApple(cliente, cache)
  return { apple, mb: comLoja(criarMusicBrainz(cliente), apple, vantagemMs) }
}

describe('a discografia completada pela Apple (0079)', () => {
  it('quem não tem disco no MusicBrainz recebe os da loja', async () => {
    const { mb, apple } = fontes()
    const { dado } = await mb.discografia(ALBERTO)
    expect(dado.total).toBe(5)
    expect(dado.daLoja).toMatch(/^https:\/\/geo\.music\.apple\.com\/artist\//)
    expect(await apple.capa(EBO)).toMatch(/mzstatic\.com/)
    // A capa e o artista já vieram com a lista: nenhum pedido a mais.
    expect(pedidos).toEqual(['search', 'lookup album'])
  })
  it('quem tem, e responde logo, nem consulta a loja', async () => {
    noMB = [{ id: 'x', title: 'Um disco' }]
    const { mb } = fontes()
    const { dado } = await mb.discografia(ALBERTO)
    expect(dado).toEqual({ grupos: noMB, total: 1 })
    expect(pedidos).toEqual([])
  })
  it('se o MusicBrainz demora, a loja é consultada ao mesmo tempo', async () => {
    demora = 150
    noMB = [{ id: 'x', title: 'Um disco' }]
    const { mb } = fontes(10)
    // O do MusicBrainz vale, mesmo chegando depois.
    expect((await mb.discografia(ALBERTO)).dado.total).toBe(1)
    expect(pedidos).toContain('search')
  })
  it('a loja fora do ar é uma falha, e não "não tem discos"', async () => {
    servidor.use(
      http.get(
        `${APPLE}/search`,
        () => new HttpResponse(null, { status: 403 }),
      ),
    )
    await expect(fontes().mb.discografia(ALBERTO)).rejects.toMatchObject({
      tipo: 'fora',
    })
  })
  it('sem ninguém com o nome na loja, a discografia fica vazia', async () => {
    servidor.use(
      http.get(`${APPLE}/search`, () => HttpResponse.json({ results: [] })),
    )
    const { dado } = await fontes().mb.discografia(ALBERTO)
    expect(dado).toEqual({ grupos: [], total: 0 })
  })
})

describe('o disco da Apple', () => {
  it('o álbum, a edição e as faixas saem de um pedido', async () => {
    const { mb } = fontes()
    await mb.discografia(ALBERTO)
    pedidos = []
    const album = (await mb.album(EBO)).dado
    expect(album.title).toBe('Tutorial de Ebó')
    expect(album['artist-credit']?.[0].artist.id).toBe(ALBERTO)
    const [edicao] = (await mb.edicoes(EBO)).dado
    const faixas = (await mb.faixas(edicao.id)).dado
    expect(faixas.media[0].tracks).toHaveLength(10)
    expect(pedidos).toEqual(['lookup song'])
  })
  it('aberto por um link, acha o artista pelo nome', async () => {
    const album = (await fontes().mb.album(EBO)).dado
    expect(album['artist-credit']?.[0].artist.id).toBe(ALBERTO)
    expect(pedidos).toContain('mb busca')
  })
  it('que saiu da loja é um disco que não existe', async () => {
    await expect(fontes().mb.album(idDaLoja('disco', 5))).rejects.toMatchObject(
      { status: 404 },
    )
  })
  it('não pergunta a nota nem o ISRC ao MusicBrainz', async () => {
    const { mb } = fontes()
    expect((await mb.notaDoPublico(EBO)).dado).toBeNull()
    expect((await mb.isrcs(idDaLoja('faixa', 1))).dado).toEqual([])
  })
})
