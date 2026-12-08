import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Cache, VALIDADE, type TipoDeDado } from '../../src/api/cache'

const DIA = 24 * 60 * 60 * 1000
let cache: Cache

// Só o Date é falso: o fake-indexeddb usa os temporizadores de verdade por
// dentro, e congelá-los travaria o banco.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-08T12:00:00Z'))
  cache = new Cache('teste-cache')
})
afterEach(async () => {
  await cache.apagarTudo()
  vi.useRealTimers()
})

describe('Cache', () => {
  it('não tem nada antes da primeira resposta', async () => {
    expect(await cache.ler('https://musicbrainz.org/ws/2/x')).toBeUndefined()
  })

  it('guarda e lê a resposta, ainda no prazo', async () => {
    await cache.guardar('url-discografia', 'discografia', {
      titulos: ['OK Computer'],
    })
    expect(await cache.ler('url-discografia')).toEqual({
      dado: { titulos: ['OK Computer'] },
      vencido: false,
    })
  })

  it('a discografia vale 7 dias (história 88)', async () => {
    await cache.guardar('url-discografia', 'discografia', 'dado')
    vi.setSystemTime(Date.now() + 7 * DIA)
    expect((await cache.ler('url-discografia'))?.vencido).toBe(false)
    vi.setSystemTime(Date.now() + 1)
    expect((await cache.ler('url-discografia'))?.vencido).toBe(true)
  })

  it('o dado vencido continua guardado, para servir quando a rede falha', async () => {
    await cache.guardar('url-busca', 'busca', 'resultado')
    vi.setSystemTime(Date.now() + 30 * DIA)
    expect(await cache.ler('url-busca')).toEqual({
      dado: 'resultado',
      vencido: true,
    })
  })

  it('cada tipo tem a validade da especificação', () => {
    const emDias = Object.fromEntries(
      Object.entries(VALIDADE).map(([tipo, ms]) => [tipo, ms / DIA]),
    ) as Record<TipoDeDado, number>
    expect(emDias).toEqual({
      busca: 1,
      discografia: 7,
      edicoes: 30,
      faixas: 30,
      artista: 30,
      listenbrainz: 7,
      wikipedia: 30,
      wikidata: 30,
    })
  })

  it('guardar de novo renova o prazo', async () => {
    await cache.guardar('url-busca', 'busca', 'antigo')
    vi.setSystemTime(Date.now() + 2 * DIA)
    await cache.guardar('url-busca', 'busca', 'novo')
    expect(await cache.ler('url-busca')).toEqual({
      dado: 'novo',
      vencido: false,
    })
  })

  it('pode ser apagado a qualquer momento', async () => {
    await cache.guardar('url-artista', 'artista', 'ficha')
    await cache.apagarTudo()
    expect(await cache.ler('url-artista')).toBeUndefined()
  })
})
