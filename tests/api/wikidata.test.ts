import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { criarWikidata, type Wikidata } from '../../src/api/wikidata'
import fotos from '../fixtures/wikidata/fotos-dos-artistas.json'
import linksRadiohead from '../fixtures/wikidata/links-radiohead.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const MO = '3ab2ee23-1c2f-458c-9c8c-ca4844729120'

let cache: Cache
let wikidata: Wikidata

beforeEach(() => {
  cache = new Cache('teste-wikidata')
  wikidata = criarWikidata(criarCliente({ cache, filas: {}, esperaBaseMs: 0 }))
})
afterEach(async () => {
  await cache.apagarTudo()
})

describe('fotos dos artistas no Wikidata (decisão 0016)', () => {
  it('uma consulta SPARQL pelo MBID (P434) traz a foto (P18) de cada artista', async () => {
    const pedidos: Request[] = []
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        pedidos.push(request)
        return HttpResponse.json(fotos)
      }),
    )

    const r = await wikidata.fotosDosArtistas([RADIOHEAD, MO])

    expect(pedidos).toHaveLength(1)
    const consulta = new URL(pedidos[0].url).searchParams.get('query')!
    expect(consulta).toContain(`VALUES ?mbid { "${RADIOHEAD}" "${MO}" }`)
    expect(consulta).toContain('wdt:P434 ?mbid ; wdt:P18 ?imagem')
    expect(r.dado.get(RADIOHEAD)).toBe('RadioheadO2211125 composite.jpg')
    expect(r.dado.get(MO)).toBe('Danish singer MØ.jpg')
  })

  it('identifica o app com o Api-User-Agent (decisão 0014)', async () => {
    let cabecalho: string | null = null
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        cabecalho = request.headers.get('Api-User-Agent')
        return HttpResponse.json(fotos)
      }),
    )

    await wikidata.fotosDosArtistas([RADIOHEAD])

    expect(cabecalho).toMatch(/^Discoteca\//)
  })

  it('lista vazia não vai à rede', async () => {
    const r = await wikidata.fotosDosArtistas([])
    expect(r.dado.size).toBe(0)
  })
})

describe('artigos da Wikipedia pelo Wikidata (Biografia, F1-6)', () => {
  it('pede só os sitelinks em português e inglês do item', async () => {
    const pedidos: URL[] = []
    servidor.use(
      http.get('https://www.wikidata.org/w/api.php', ({ request }) => {
        pedidos.push(new URL(request.url))
        return HttpResponse.json(linksRadiohead)
      }),
    )

    const r = await wikidata.artigosDaWikipedia('Q44190')

    expect(r.dado).toEqual({ pt: 'Radiohead', en: 'Radiohead' })
    const p = pedidos[0].searchParams
    expect(p.get('action')).toBe('wbgetentities')
    expect(p.get('ids')).toBe('Q44190')
    expect(p.get('props')).toBe('sitelinks')
    expect(p.get('sitefilter')).toBe('ptwiki|enwiki')
    expect(p.get('origin')).toBe('*')
  })

  it('sem artigo em português, só o inglês', async () => {
    servidor.use(
      http.get('https://www.wikidata.org/w/api.php', () =>
        HttpResponse.json({
          entities: {
            Q1: {
              id: 'Q1',
              sitelinks: { enwiki: { site: 'enwiki', title: 'Algo' } },
            },
          },
        }),
      ),
    )

    expect((await wikidata.artigosDaWikipedia('Q1')).dado).toEqual({
      en: 'Algo',
    })
  })
})
