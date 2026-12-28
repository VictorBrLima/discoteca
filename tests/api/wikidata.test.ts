import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { criarWikidata, type Wikidata } from '../../src/api/wikidata'
import artigosOkComputer from '../fixtures/wikidata/artigos-ok-computer.json'
import avaliacoesWastingLight from '../fixtures/wikidata/avaliacoes-wasting-light.json'
import discos from '../fixtures/wikidata/discos-dos-artistas.json'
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

describe('discos dos artistas no Wikidata (decisão 0076)', () => {
  it('os álbuns de cada artista, num pedido só, sem ao vivo nem sem título', async () => {
    const pedidos: Request[] = []
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        pedidos.push(request)
        return HttpResponse.json(discos)
      }),
    )
    const [CRIOLO, RAEL, NIRVANA] = [
      '51af0b6a-083a-4da7-99ee-3a94843269c2',
      'fd4c2460-5641-43d4-bf55-109e60b4ea50',
      '5b11f4ce-a62d-471e-81fc-a69a8278c7da',
    ]
    const { dado } = await wikidata.discosDosArtistas([CRIOLO, RAEL, NIRVANA])

    expect(pedidos).toHaveLength(1)
    expect(dado.get(NIRVANA)?.[0]).toEqual({
      id: '1b022e01-4da6-387b-8658-8678046e4cef',
      titulo: 'Nevermind',
    })
    expect(dado.get(RAEL)).toHaveLength(2)
    // "Criolo Doido Live in SP" fica de fora.
    expect(dado.get(CRIOLO)?.map((d) => d.titulo)).toEqual([
      'Nó na Orelha',
      'Ainda Há Tempo',
      'Convoque seu Buda',
      'Espiral de Ilusão',
    ])
  })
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

describe('notas e prêmios de um álbum (F1-11, decisão 0027)', () => {
  const WASTING_LIGHT = '91825bcf-e51d-4357-986c-ac2a49b4d205'

  it('uma consulta pelo release group (P436) traz notas, prêmios e indicações', async () => {
    const pedidos: Request[] = []
    servidor.use(
      http.get('https://query.wikidata.org/sparql', ({ request }) => {
        pedidos.push(request)
        return HttpResponse.json(avaliacoesWastingLight)
      }),
    )
    const { dado } = await wikidata.avaliacoes(WASTING_LIGHT)
    await wikidata.avaliacoes(WASTING_LIGHT)

    // A segunda vem do cache.
    expect(pedidos).toHaveLength(1)
    const consulta = new URL(pedidos[0].url).searchParams.get('query')!
    expect(consulta).toContain(`wdt:P436 "${WASTING_LIGHT}"`)
    expect(consulta).toContain('wikibase:language "pt-br,pt,mul,en"')
    expect(dado).toHaveLength(6)
    expect(dado).toContainEqual({
      tipo: 'nota',
      id: 'Q31181',
      nome: 'AllMusic',
      nota: '4.5',
      ano: null,
    })
    expect(dado).toContainEqual(
      expect.objectContaining({
        tipo: 'premio',
        nome: 'Grammy Award para melhor álbum de rock',
        ano: 2012,
      }),
    )
  })

  it('sem rótulo em nenhuma língua, o nome fica vazio em vez do código', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json({
          results: {
            bindings: [
              {
                tipo: { value: 'premio' },
                item: { value: 'http://www.wikidata.org/entity/Q1' },
                itemLabel: { value: 'Q1' },
              },
            ],
          },
        }),
      ),
    )
    expect((await wikidata.avaliacoes(WASTING_LIGHT)).dado).toEqual([
      { tipo: 'premio', id: 'Q1', nome: null, ano: null },
    ])
  })
})

describe('artigosDoDisco (história 62)', () => {
  const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'

  it('com dois itens no mesmo álbum, fica o que tem o título do disco', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json(artigosOkComputer),
      ),
    )
    const { dado } = await wikidata.artigosDoDisco(OK_COMPUTER, 'OK Computer')
    expect(dado).toEqual({ pt: 'OK Computer', en: 'OK Computer' })
  })

  it('sem artigo, vazio', async () => {
    servidor.use(
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json({ results: { bindings: [] } }),
      ),
    )
    const { dado } = await wikidata.artigosDoDisco(OK_COMPUTER, 'OK Computer')
    expect(dado).toEqual({})
  })
})
