import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { criarWikipedia, type Wikipedia } from '../../src/api/wikipedia'
import bioPt from '../fixtures/wikipedia/bio-radiohead-pt.json'
import { servidor } from '../msw/servidor'

let cache: Cache
let wikipedia: Wikipedia

beforeEach(() => {
  cache = new Cache('teste-wikipedia')
  wikipedia = criarWikipedia(
    criarCliente({ cache, filas: {}, esperaBaseMs: 0 }),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
})

describe('extrato da Wikipedia (Biografia, F1-6)', () => {
  it('pede o artigo inteiro em texto puro, com os títulos de seção', async () => {
    const pedidos: Request[] = []
    servidor.use(
      http.get('https://pt.wikipedia.org/w/api.php', ({ request }) => {
        pedidos.push(request)
        return HttpResponse.json(bioPt)
      }),
    )

    const r = await wikipedia.extrato('pt', 'Radiohead')

    expect(r.dado?.titulo).toBe('Radiohead')
    expect(r.dado?.texto).toMatch(/^Radiohead é uma banda britânica/)
    const p = new URL(pedidos[0].url).searchParams
    expect(p.get('action')).toBe('query')
    expect(p.get('prop')).toBe('extracts')
    expect(p.get('explaintext')).toBe('1')
    expect(p.get('exsectionformat')).toBe('wiki')
    expect(p.get('redirects')).toBe('1')
    expect(p.get('titles')).toBe('Radiohead')
    expect(p.get('formatversion')).toBe('2')
    expect(pedidos[0].headers.get('Api-User-Agent')).toMatch(/^Discoteca/)
  })

  it('a inglesa usa o domínio en', async () => {
    let host = ''
    servidor.use(
      http.get('https://en.wikipedia.org/w/api.php', ({ request }) => {
        host = new URL(request.url).host
        return HttpResponse.json(bioPt)
      }),
    )
    await wikipedia.extrato('en', 'Radiohead')
    expect(host).toBe('en.wikipedia.org')
  })

  it('página que não existe dá null', async () => {
    servidor.use(
      http.get('https://pt.wikipedia.org/w/api.php', () =>
        HttpResponse.json({
          batchcomplete: true,
          query: { pages: [{ ns: 0, title: 'Nada', missing: true }] },
        }),
      ),
    )
    expect((await wikipedia.extrato('pt', 'Nada')).dado).toBeNull()
  })

  it('o artigo já lido abre do cache, sem ir à rede', async () => {
    let chamadas = 0
    servidor.use(
      http.get('https://pt.wikipedia.org/w/api.php', () => {
        chamadas++
        return HttpResponse.json(bioPt)
      }),
    )
    await wikipedia.extrato('pt', 'Radiohead')
    await wikipedia.extrato('pt', 'Radiohead')
    expect(chamadas).toBe(1)
  })
})
