import { describe, expect, it } from 'vitest'
import {
  gravarFixtures,
  UA,
  type Dependencias,
} from '../../scripts/fixture/gravar'

const URL_A = 'https://musicbrainz.org/ws/2/release?release-group=a&fmt=json'
const URL_B = 'https://musicbrainz.org/ws/2/release?release-group=b&fmt=json'

/** Respostas em sequência, o que foi gravado e cada espera, sem rede nem relógio. */
function falso(respostas: Array<{ status: number; corpo: string }>) {
  const pedidos: Array<{ url: string; cabecalhos: Headers }> = []
  const gravados: Record<string, string> = {}
  const esperas: number[] = []
  const deps: Dependencias = {
    obter: async (url, init) => {
      pedidos.push({ url, cabecalhos: new Headers(init?.headers) })
      const proxima = respostas.shift()
      if (!proxima) throw new Error('pedido a mais')
      return new Response(proxima.corpo, { status: proxima.status })
    },
    escrever: async (caminho, texto) => {
      gravados[caminho] = texto
    },
    esperar: async (ms) => {
      esperas.push(ms)
    },
  }
  return { deps, pedidos, gravados, esperas }
}

const corpo = '{"release-count":1,"releases":[{"id":"x","title":"X"}]}'

describe('gravarFixtures', () => {
  it('grava a resposta como veio, sem reformatar', async () => {
    const { deps, gravados } = falso([{ status: 200, corpo }])
    await gravarFixtures([{ url: URL_A, arquivo: 'a.json' }], deps)
    expect(gravados).toEqual({ 'a.json': corpo })
  })

  it('identifica o app no User-Agent e pede JSON', async () => {
    const { deps, pedidos } = falso([{ status: 200, corpo }])
    await gravarFixtures([{ url: URL_A, arquivo: 'a.json' }], deps)
    expect(pedidos[0].url).toBe(URL_A)
    expect(pedidos[0].cabecalhos.get('User-Agent')).toBe(UA)
    expect(pedidos[0].cabecalhos.get('Accept')).toBe('application/json')
  })

  it('503 tenta de novo depois de 3 s × número da tentativa', async () => {
    const { deps, gravados, esperas } = falso([
      { status: 503, corpo: '' },
      { status: 503, corpo: '' },
      { status: 200, corpo },
    ])
    await gravarFixtures([{ url: URL_A, arquivo: 'a.json' }], deps)
    expect(esperas).toEqual([3000, 6000])
    expect(gravados['a.json']).toBe(corpo)
  })

  it('depois de 4 tentativas com 503, desiste sem gravar', async () => {
    const { deps, gravados } = falso(
      Array.from({ length: 4 }, () => ({ status: 503, corpo: '' })),
    )
    await expect(
      gravarFixtures([{ url: URL_A, arquivo: 'a.json' }], deps),
    ).rejects.toThrow('HTTP 503')
    expect(gravados).toEqual({})
  })

  it('404 desiste na hora, sem gravar', async () => {
    const { deps, gravados, esperas } = falso([{ status: 404, corpo: '' }])
    await expect(
      gravarFixtures([{ url: URL_A, arquivo: 'a.json' }], deps),
    ).rejects.toThrow('HTTP 404')
    expect(gravados).toEqual({})
    expect(esperas).toEqual([])
  })

  it('resposta que não é JSON não é gravada', async () => {
    const { deps, gravados } = falso([{ status: 200, corpo: '<html>' }])
    await expect(
      gravarFixtures([{ url: URL_A, arquivo: 'a.json' }], deps),
    ).rejects.toThrow('não é JSON')
    expect(gravados).toEqual({})
  })

  it('entre um pedido e o seguinte espera 1,1 s, o limite do MusicBrainz', async () => {
    const { deps, gravados, esperas } = falso([
      { status: 200, corpo },
      { status: 200, corpo },
    ])
    await gravarFixtures(
      [
        { url: URL_A, arquivo: 'a.json' },
        { url: URL_B, arquivo: 'b.json' },
      ],
      deps,
    )
    expect(esperas).toEqual([1100])
    expect(Object.keys(gravados)).toEqual(['a.json', 'b.json'])
  })
})
