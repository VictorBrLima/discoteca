import { describe, expect, it } from 'vitest'
import {
  baixarTexto,
  obterJson,
  paginarRanking,
  RespostaNaoJson,
  UA,
  type Rede,
} from '../../scripts/rede'

const URL_A = 'https://api.listenbrainz.org/1/stats/sitewide/artists'

type Resposta = { status: number; corpo: string } | 'falha de rede'

/** Respostas em sequência, cada pedido e cada espera, sem rede nem relógio. */
function falsa(respostas: Resposta[]) {
  const pedidos: Array<{ url: string; cabecalhos: Headers }> = []
  const esperas: number[] = []
  const rede: Rede = {
    obter: async (url, init) => {
      pedidos.push({ url, cabecalhos: new Headers(init?.headers) })
      const proxima = respostas.shift()
      if (!proxima) throw new Error('pedido a mais')
      if (proxima === 'falha de rede') throw new TypeError('fetch failed')
      return new Response(proxima.corpo, { status: proxima.status })
    },
    esperar: async (ms) => {
      esperas.push(ms)
    },
  }
  return { rede, pedidos, esperas }
}

/** Uma página do ranking de artistas com `n` itens. */
function pagina(n: number, inicio = 0) {
  const artists = Array.from({ length: n }, (_, i) => ({
    artist_mbid: `mbid-${inicio + i}`,
    artist_name: `Artista ${inicio + i}`,
  }))
  return { status: 200, corpo: JSON.stringify({ payload: { artists } }) }
}

const PAGINA_ANTIRROBO =
  '<!DOCTYPE html><html><head><title>Verifying your browser</title></head></html>'

describe('baixarTexto', () => {
  it('identifica o app no User-Agent e pede JSON', async () => {
    const { rede, pedidos } = falsa([{ status: 200, corpo: '{}' }])
    await baixarTexto(URL_A, rede)
    expect(pedidos[0].cabecalhos.get('User-Agent')).toBe(UA)
    expect(pedidos[0].cabecalhos.get('Accept')).toBe('application/json')
  })

  it('503 e 429 tentam de novo depois de 3 s × número da tentativa', async () => {
    const { rede, esperas } = falsa([
      { status: 503, corpo: '' },
      { status: 429, corpo: '' },
      { status: 200, corpo: '{"ok":1}' },
    ])
    expect(await baixarTexto(URL_A, rede)).toBe('{"ok":1}')
    expect(esperas).toEqual([3000, 6000])
  })

  it('falha de rede também tenta de novo', async () => {
    const { rede, esperas } = falsa([
      'falha de rede',
      { status: 200, corpo: '{}' },
    ])
    expect(await baixarTexto(URL_A, rede)).toBe('{}')
    expect(esperas).toEqual([3000])
  })

  it('o script pode pedir mais tentativas', async () => {
    const { rede } = falsa([
      ...Array.from({ length: 5 }, () => ({ status: 503, corpo: '' })),
      { status: 200, corpo: 'ok' },
    ])
    expect(await baixarTexto(URL_A, { ...rede, tentativas: 6 })).toBe('ok')
  })

  it('depois de 4 tentativas com 503, desiste', async () => {
    const { rede, pedidos } = falsa(
      Array.from({ length: 4 }, () => ({ status: 503, corpo: '' })),
    )
    await expect(baixarTexto(URL_A, rede)).rejects.toThrow('HTTP 503')
    expect(pedidos).toHaveLength(4)
  })

  it('404 desiste na hora', async () => {
    const { rede, esperas } = falsa([{ status: 404, corpo: '' }])
    await expect(baixarTexto(URL_A, rede)).rejects.toThrow('HTTP 404')
    expect(esperas).toEqual([])
  })
})

describe('obterJson', () => {
  it('lê a resposta como JSON', async () => {
    const { rede } = falsa([{ status: 200, corpo: '{"payload":{"n":1}}' }])
    expect(await obterJson(URL_A, rede)).toEqual({ payload: { n: 1 } })
  })

  it('a página antirrobô (200 em HTML) vira RespostaNaoJson, sem nova tentativa', async () => {
    const { rede, pedidos } = falsa([{ status: 200, corpo: PAGINA_ANTIRROBO }])
    await expect(obterJson(URL_A, rede)).rejects.toBeInstanceOf(RespostaNaoJson)
    expect(pedidos).toHaveLength(1)
  })
})

describe('paginarRanking', () => {
  it('pede o ranking geral de todos os tempos, em páginas de até 1000', async () => {
    const { rede, pedidos } = falsa([
      pagina(1000),
      pagina(1000, 1000),
      pagina(500, 2000),
    ])
    const lista = await paginarRanking('artists', 2500, rede)
    expect(lista).toHaveLength(2500)
    expect(pedidos.map((p) => new URL(p.url).search)).toEqual([
      '?range=all_time&count=1000&offset=0',
      '?range=all_time&count=1000&offset=1000',
      '?range=all_time&count=500&offset=2000',
    ])
    expect(new URL(pedidos[0].url).pathname).toBe('/1/stats/sitewide/artists')
  })

  it('lê a lista do payload de cada ranking', async () => {
    const { rede } = falsa([
      {
        status: 200,
        corpo: JSON.stringify({
          payload: { release_groups: [{ release_group_mbid: 'a' }] },
        }),
      },
      {
        status: 200,
        corpo: JSON.stringify({ payload: { release_groups: [] } }),
      },
    ])
    expect(await paginarRanking('release-groups', 5, rede)).toEqual([
      { release_group_mbid: 'a' },
    ])
  })

  it('uma página vazia encerra a paginação', async () => {
    const { rede, pedidos } = falsa([pagina(1000), pagina(0)])
    expect(await paginarRanking('artists', 3000, rede)).toHaveLength(1000)
    expect(pedidos).toHaveLength(2)
  })

  it('espera 1,1 s entre as páginas, o limite do ListenBrainz', async () => {
    const { rede, esperas } = falsa([pagina(1000), pagina(1000, 1000)])
    await paginarRanking('artists', 2000, rede)
    expect(esperas).toEqual([1100])
  })

  it('ranking bloqueado pela verificação antirrobô lança RespostaNaoJson', async () => {
    const { rede } = falsa([{ status: 200, corpo: PAGINA_ANTIRROBO }])
    await expect(paginarRanking('artists', 1000, rede)).rejects.toBeInstanceOf(
      RespostaNaoJson,
    )
  })
})
