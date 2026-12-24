import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente, type Cliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import discografia from '../fixtures/musicbrainz/discografia-radiohead.json'
import resumo from '../fixtures/wikipedia/resumo-radiohead.json'
import { servidor } from '../msw/servidor'

const IDENTIFICADOR =
  'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'
const DIA = 24 * 60 * 60 * 1000
const MB = 'https://musicbrainz.org/ws/2/release-group'
const URL_DISCOGRAFIA = `${MB}?artist=a74b1b7f-71a5-4011-9441-d0b5e4122711&type=album&limit=100&fmt=json`

let cache: Cache
let filaMB: Fila
let cliente: Cliente

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-08T12:00:00Z'))
  cache = new Cache('teste-cliente')
  filaMB = new Fila(0)
  // Espera base 0: as novas tentativas acontecem sem esperar de verdade.
  cliente = criarCliente({
    cache,
    filas: { MusicBrainz: filaMB },
    esperaBaseMs: 0,
  })
})
afterEach(async () => {
  await cache.apagarTudo()
  vi.useRealTimers()
})

/** Registra um handler e conta quantas vezes ele foi chamado. */
function responder(url: string, ...respostas: Array<() => Response>) {
  const chamadas: Request[] = []
  servidor.use(
    http.get(url, ({ request }) => {
      chamadas.push(request)
      const proxima = respostas.length > 1 ? respostas.shift()! : respostas[0]
      return proxima()
    }),
  )
  return chamadas
}

const pedirDiscografia = () =>
  cliente.obter({
    fonte: 'MusicBrainz',
    url: URL_DISCOGRAFIA,
    tipo: 'discografia',
  })

describe('cliente das APIs', () => {
  it('a primeira visita vai à rede e guarda a resposta', async () => {
    const chamadas = responder(MB, () => HttpResponse.json(discografia))
    const r = await pedirDiscografia()
    expect(r).toEqual({ dado: discografia, vencido: false })
    expect(chamadas).toHaveLength(1)
    expect((await cache.ler(URL_DISCOGRAFIA))?.dado).toEqual(discografia)
  })

  it('200 que não é JSON vira ErroApi "fora" e não vai para o cache', async () => {
    const chamadas = responder(MB, () =>
      HttpResponse.html('<html>Em manutenção</html>'),
    )
    await expect(pedirDiscografia()).rejects.toMatchObject({
      name: 'ErroApi',
      tipo: 'fora',
      fonte: 'MusicBrainz',
    })
    expect(chamadas).toHaveLength(1)
    expect(await cache.ler(URL_DISCOGRAFIA)).toBeUndefined()
  })

  it('200 que não é JSON com dado vencido guardado: serve o vencido e avisa', async () => {
    responder(
      MB,
      () => HttpResponse.json(discografia),
      () => HttpResponse.html('<html>Em manutenção</html>'),
    )
    await pedirDiscografia()
    vi.setSystemTime(Date.now() + 8 * DIA)
    const r = await pedirDiscografia()
    expect(r).toMatchObject({ dado: discografia, vencido: true })
  })

  it('discografia no prazo abre sem ir à rede (história 88)', async () => {
    const chamadas = responder(MB, () => HttpResponse.json(discografia))
    await pedirDiscografia()
    vi.setSystemTime(Date.now() + 6 * DIA)
    const r = await pedirDiscografia()
    expect(r.dado).toEqual(discografia)
    expect(chamadas).toHaveLength(1)
  })

  it('dado vencido é atualizado pela rede', async () => {
    await cache.guardar(URL_DISCOGRAFIA, 'discografia', { antigo: true })
    vi.setSystemTime(Date.now() + 8 * DIA)
    responder(MB, () => HttpResponse.json(discografia))
    expect(await pedirDiscografia()).toEqual({
      dado: discografia,
      vencido: false,
    })
  })

  it('sem rede, serve o dado vencido e avisa', async () => {
    await cache.guardar(URL_DISCOGRAFIA, 'discografia', { antigo: true })
    vi.setSystemTime(Date.now() + 8 * DIA)
    responder(MB, () => HttpResponse.error())
    const r = await pedirDiscografia()
    expect(r.dado).toEqual({ antigo: true })
    expect(r.vencido).toBe(true)
    expect(r.erro).toMatchObject({ tipo: 'sem-rede', fonte: 'MusicBrainz' })
  })

  it('sem rede e sem nada guardado, lança o erro', async () => {
    const chamadas = responder(MB, () => HttpResponse.error())
    await expect(pedirDiscografia()).rejects.toMatchObject({ tipo: 'sem-rede' })
    expect(chamadas).toHaveLength(4)
  })

  it('com o navegador sem internet, serve o guardado sem ir à rede (Fase 7)', async () => {
    await cache.guardar(URL_DISCOGRAFIA, 'discografia', { antigo: true })
    vi.setSystemTime(Date.now() + 8 * DIA)
    const chamadas = responder(MB, () => HttpResponse.json(discografia))
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    try {
      const r = await pedirDiscografia()
      expect(r).toMatchObject({ dado: { antigo: true }, vencido: true })
      expect(r.erro).toMatchObject({ tipo: 'sem-rede' })
      await expect(
        cliente.obter({
          fonte: 'MusicBrainz',
          url: `${MB}?outra=1`,
          tipo: 'discografia',
        }),
      ).rejects.toMatchObject({ tipo: 'sem-rede' })
      expect(chamadas).toHaveLength(0)
    } finally {
      online.mockRestore()
    }
  })

  it('503 seguido de resposta boa: tenta de novo e entrega', async () => {
    const chamadas = responder(
      MB,
      () => new HttpResponse(null, { status: 503 }),
      () => HttpResponse.json(discografia),
    )
    expect((await pedirDiscografia()).dado).toEqual(discografia)
    expect(chamadas).toHaveLength(2)
  })

  it('o MusicBrainz passa pela fila, com prioridade e grupo de quem pediu', async () => {
    responder(MB, () => HttpResponse.json(discografia))
    const vez = vi.spyOn(filaMB, 'vez')
    await cliente.obter({
      fonte: 'MusicBrainz',
      url: URL_DISCOGRAFIA,
      tipo: 'busca',
      prioridade: 'baixa',
      grupo: 'busca',
    })
    expect(vez).toHaveBeenCalledWith({
      prioridade: 'baixa',
      grupo: 'busca',
      signal: undefined,
    })
  })

  it('cancelar não vira erro, mesmo com dado vencido guardado', async () => {
    await cache.guardar(URL_DISCOGRAFIA, 'discografia', { antigo: true })
    vi.setSystemTime(Date.now() + 8 * DIA)
    await expect(
      cliente.obter({
        fonte: 'MusicBrainz',
        url: URL_DISCOGRAFIA,
        tipo: 'discografia',
        signal: AbortSignal.abort(),
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('identificação (decisão 0014)', () => {
  it('o MusicBrainz não recebe cabeçalho próprio', async () => {
    const chamadas = responder(MB, () => HttpResponse.json(discografia))
    await pedirDiscografia()
    expect(chamadas[0].headers.get('Api-User-Agent')).toBeNull()
  })

  it('a Wikipedia recebe o Api-User-Agent', async () => {
    const url = 'https://pt.wikipedia.org/api/rest_v1/page/summary/Radiohead'
    const chamadas = responder(url, () => HttpResponse.json(resumo))
    const r = await cliente.obter({
      fonte: 'Wikipedia',
      url,
      tipo: 'wikipedia',
    })
    expect(r.dado).toEqual(resumo)
    expect(chamadas[0].headers.get('Api-User-Agent')).toBe(IDENTIFICADOR)
  })

  it('a API action da Wikimedia recebe origin=*', async () => {
    const chamadas = responder('https://www.wikidata.org/w/api.php', () =>
      HttpResponse.json({ entities: {} }),
    )
    await cliente.obter({
      fonte: 'Wikidata',
      url: 'https://www.wikidata.org/w/api.php?action=wbgetentities&ids=Q44190&format=json',
      tipo: 'wikidata',
    })
    const pedida = new URL(chamadas[0].url)
    expect(pedida.searchParams.get('origin')).toBe('*')
    expect(chamadas[0].headers.get('Api-User-Agent')).toBe(IDENTIFICADOR)
  })
})
