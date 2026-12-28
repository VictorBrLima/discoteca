import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCapas } from '../../src/api/capas'
import { criarCatalogo } from '../../src/api/catalogo'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { acharCapa, montarAlbum, montarArtista } from '../../src/api/pacote'
import { edicaoExibida, edicoesDoAlbum } from '../../src/dominio/edicoes'
import parecidos from '../fixtures/listenbrainz/parecidos-radiohead.json'
import album from '../fixtures/musicbrainz/album-ok-computer.json'
import artista from '../fixtures/musicbrainz/artista-radiohead.json'
import { paginasDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import edicoes from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import faixas from '../fixtures/musicbrainz/faixas-ok-computer.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const ORIGINAL = '1834eae1-741b-3c03-9ca5-0df3decb43ea'
const MB = 'https://musicbrainz.org/ws/2'
const SERVIDOR = 'https://servidor.test'
const FUNCAO = `${SERVIDOR}/rest/v1/rpc`

let cache: Cache
beforeEach(() => {
  cache = new Cache('teste-catalogo')
})
afterEach(() => cache.apagarTudo())

const catalogo = (pacienciaMs?: number) =>
  criarCatalogo({ url: SERVIDOR, chave: 'publica', pacienciaMs })

const fontes = () => ({ filas: { MusicBrainz: new Fila(0) }, esperaBaseMs: 0 })

/** Como o servidor devolve um pacote atualizado há tantos dias. */
const doServidor = (respostas: object, dias = 0) => ({
  respostas,
  atualizado_em: new Date(Date.now() - dias * 86_400_000).toISOString(),
})

/** O app com o catálogo ligado. */
function app(c = catalogo()) {
  const cliente = criarCliente({
    cache,
    filas: {},
    catalogo: c,
    esperaBaseMs: 0,
  })
  return {
    musicbrainz: criarMusicBrainz(cliente),
    listenbrainz: criarListenBrainz(cliente),
  }
}

/** As fontes no ar; devolve o caminho de cada pedido que chega. */
function fontesNoAr() {
  const pedidos: string[] = []
  const responder = (url: string, corpo: (pedido: URL) => unknown) =>
    http.get(url, ({ request }) => {
      const endereco = new URL(request.url)
      pedidos.push(endereco.pathname)
      return HttpResponse.json(corpo(endereco) as object)
    })
  servidor.use(
    responder(`${MB}/artist/${RADIOHEAD}`, () => artista),
    responder(`${MB}/release-group`, (u) =>
      u.searchParams.get('offset') === '0'
        ? paginasDaRadiohead[0]
        : paginasDaRadiohead[1],
    ),
    responder(`${MB}/release-group/${OK_COMPUTER}`, () => album),
    responder(`${MB}/release`, () => edicoes),
    responder(`${MB}/release/${ORIGINAL}`, () => faixas),
    responder(
      'https://labs.api.listenbrainz.org/similar-artists/json',
      () => parecidos,
    ),
    responder('https://query.wikidata.org/sparql', () => ({
      results: {
        bindings: [
          {
            artista: { value: parecidos[0].artist_mbid },
            disco: { value: OK_COMPUTER },
            titulo: { value: 'Um disco' },
          },
        ],
      },
    })),
    http.post('https://api.listenbrainz.org/1/popularity/release-group', () =>
      HttpResponse.json([]),
    ),
  )
  return pedidos
}

describe('o que o servidor guarda serve ao app (0077)', () => {
  it('o disco: edições, original e faixas saem iguais, sem ir à fonte', async () => {
    const pedidos = fontesNoAr()
    const { respostas, nomes } = await montarAlbum(OK_COMPUTER, fontes())
    expect(nomes).toMatchObject([
      { tipo: 'album', nome: 'OK Computer', busca: 'ok computer', ano: 1997 },
    ])
    const direto = criarMusicBrainz(
      criarCliente({
        cache: new Cache('teste-catalogo-direto'),
        filas: {},
        esperaBaseMs: 0,
      }),
    )
    const daFonte = (await direto.edicoes(OK_COMPUTER)).dado
    pedidos.length = 0
    let idas = 0
    servidor.use(
      http.post(`${FUNCAO}/abrir_catalogo`, async ({ request }) => {
        idas++
        expect(request.headers.get('apikey')).toBe('publica')
        expect(await request.json()).toEqual({
          p_tipo: 'album',
          p_id: OK_COMPUTER,
        })
        return HttpResponse.json(doServidor(respostas))
      }),
    )

    const { musicbrainz } = app()
    const [disco, lidas] = await Promise.all([
      musicbrainz.album(OK_COMPUTER),
      musicbrainz.edicoes(OK_COMPUTER),
    ])
    expect(disco.dado.title).toBe('OK Computer')
    const escolher = (lista: typeof daFonte) => {
      const { seletor } = edicoesDoAlbum(lista, '1997-05-21')
      return seletor.map((o) => [o.edicao.id, o.marca, o.link])
    }
    expect(escolher(lidas.dado)).toEqual(escolher(daFonte))
    const original = edicaoExibida(
      edicoesDoAlbum(lidas.dado, '1997-05-21'),
      null,
    )!
    expect(original.edicao.id).toBe(ORIGINAL)
    const { dado } = await musicbrainz.faixas(ORIGINAL)
    expect(dado.media[0].tracks!.map((f) => f.title)).toEqual(
      faixas.media[0].tracks.map((f) => f.title),
    )
    expect(pedidos).toEqual([])
    expect(idas).toBe(1)
  })

  it('o artista: discografia inteira, parecidos com o disco e os nomes da busca', async () => {
    const pedidos = fontesNoAr()
    const { respostas, nomes, filhos } = await montarArtista(
      RADIOHEAD,
      fontes(),
    )
    expect(nomes[0]).toMatchObject({ tipo: 'artista', busca: 'radiohead' })
    expect(filhos).toContain(OK_COMPUTER)
    expect(nomes.find((n) => n.id === OK_COMPUTER)).toMatchObject({
      nome: 'OK Computer',
      artista: 'Radiohead',
      ano: 1997,
    })
    pedidos.length = 0
    servidor.use(
      http.post(`${FUNCAO}/abrir_catalogo`, () =>
        HttpResponse.json(doServidor(respostas)),
      ),
    )
    const { musicbrainz, listenbrainz } = app()
    expect((await musicbrainz.artista(RADIOHEAD)).dado.name).toBe('Radiohead')
    expect((await musicbrainz.discografia(RADIOHEAD)).dado.grupos).toHaveLength(
      108,
    )
    const lista = (await listenbrainz.artistasParecidos(RADIOHEAD)).dado
    expect(lista[0].disco).toEqual({ id: OK_COMPUTER, titulo: 'Um disco' })
    expect(lista[1].disco).toBeNull()
    expect(pedidos).toEqual([])
  })

  it('sem os parecidos, o resto do artista fica', async () => {
    fontesNoAr()
    servidor.use(
      http.get('https://labs.api.listenbrainz.org/similar-artists/json', () =>
        HttpResponse.json({}, { status: 401 }),
      ),
    )
    const { respostas } = await montarArtista(RADIOHEAD, fontes())
    expect(Object.keys(respostas)).toHaveLength(3)
  })

  it('a capa: guarda o caminho, e não a imagem', async () => {
    const caminho =
      'mbid-30702389-5c67-4438-9ea0-2351c8de0f1d/mbid-30702389-5c67-4438-9ea0-2351c8de0f1d-43287476628'
    const frente = `https://coverartarchive.org/release-group/${OK_COMPUTER}/front-250`
    servidor.use(
      http.get(
        frente,
        () =>
          new Response(null, {
            status: 307,
            headers: {
              Location: `https://archive.org/download/${caminho}_thumb250.jpg`,
            },
          }),
      ),
    )
    expect(await acharCapa(OK_COMPUTER)).toBe(caminho)
    servidor.use(http.get(frente, () => new Response(null, { status: 404 })))
    expect(await acharCapa(OK_COMPUTER)).toBeNull()
    servidor.use(http.get(frente, () => new Response(null, { status: 503 })))
    await expect(acharCapa(OK_COMPUTER)).rejects.toThrow()
  })
})

describe('sem resposta do servidor, a fonte responde (0077)', () => {
  it.each([
    ['ainda não guardou', () => HttpResponse.json(null)],
    ['a função não existe', () => HttpResponse.json({}, { status: 404 })],
    ['demora', () => new Promise<never>(() => {})],
  ])('%s', async (_, resposta) => {
    const pedidos = fontesNoAr()
    servidor.use(http.post(`${FUNCAO}/abrir_catalogo`, resposta))
    const { musicbrainz } = app(catalogo(20))
    expect((await musicbrainz.album(OK_COMPUTER)).dado.title).toBe(
      'OK Computer',
    )
    expect(pedidos).toEqual([`/ws/2/release-group/${OK_COMPUTER}`])
  })

  it('uma cópia do servidor mais velha que a daqui não a substitui', async () => {
    const pedidos = fontesNoAr()
    const { respostas } = await montarAlbum(OK_COMPUTER, fontes())
    const [chaveDoDisco] = Object.keys(respostas)
    const DIA = 86_400_000
    await cache.guardarDoServidor(
      { [chaveDoDisco]: { tipo: 'edicoes', dado: { title: 'daqui' } } },
      Date.now() - 31 * DIA,
    )
    let dias = 40
    servidor.use(
      http.post(`${FUNCAO}/abrir_catalogo`, () =>
        HttpResponse.json(doServidor(respostas, dias)),
      ),
    )
    pedidos.length = 0
    // Mais velha que a daqui, que venceu: quem atualiza é a fonte.
    await app().musicbrainz.album(OK_COMPUTER)
    expect(pedidos).toHaveLength(1)

    await cache.apagarTudo()
    dias = 10
    pedidos.length = 0
    await app().musicbrainz.album(OK_COMPUTER)
    expect(pedidos).toEqual([])
    const { salvoEm } = (await cache.ler(chaveDoDisco))!
    expect(Date.now() - salvoEm).toBeGreaterThan(9 * DIA)
  })

  it('depois de uma falha, o servidor descansa', async () => {
    let idas = 0
    servidor.use(
      http.post(`${FUNCAO}/abrir_catalogo`, () => {
        idas++
        return HttpResponse.error()
      }),
    )
    const c = catalogo()
    expect(await c.abrir({ tipo: 'album', id: 'a' })).toBeNull()
    expect(await c.abrir({ tipo: 'album', id: 'b' })).toBeNull()
    expect(idas).toBe(1)
  })
})

describe('onde está cada capa (0077)', () => {
  it('junta os discos da tela num pedido e guarda no navegador', async () => {
    const pedidos: string[][] = []
    const servico = {
      capas: async (albuns: readonly string[]) => {
        pedidos.push([...albuns])
        return new Map<string, string | null>([
          ['a', 'caminho'],
          ['b', null],
        ])
      },
    }
    const capas = criarCapas(servico, cache)
    const [a, b, c] = await Promise.all(['a', 'b', 'c'].map(capas.buscar))
    expect([a, b, c]).toEqual(['caminho', null, undefined])
    expect(pedidos).toEqual([['a', 'b', 'c']])
    expect(capas.conhecida('a')).toEqual({ caminho: 'caminho' })
    // O que o servidor não sabia não volta a ser perguntado a cada tela.
    expect(capas.conhecida('c')).toEqual({ caminho: undefined })
    expect(await capas.buscar('c')).toBeUndefined()
    expect(pedidos).toHaveLength(1)

    // Outra visita: só o que o servidor não sabia volta a ser perguntado.
    const depois = criarCapas(servico, cache)
    expect(await depois.buscar('a')).toBe('caminho')
    expect(await depois.buscar('b')).toBeNull()
    expect(pedidos).toHaveLength(1)
  })
})
