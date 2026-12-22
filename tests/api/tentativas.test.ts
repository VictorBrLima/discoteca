import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErroApi } from '../../src/api/erros'
import { comTentativas } from '../../src/api/tentativas'

// Relógio falso: as esperas de 3 s, 6 s, 9 s passam sem esperar de verdade.
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function resposta(status: number, cabecalhos: Record<string, string> = {}) {
  return new Response(status === 204 ? null : '{}', {
    status,
    headers: cabecalhos,
  })
}

/** Um `fazer` que devolve, em ordem, as respostas (ou falhas) dadas. */
function sequencia(...passos: Array<number | Response | Error>) {
  return vi.fn(async () => {
    const passo = passos.shift()
    if (passo === undefined) throw new Error('chamada a mais')
    if (passo instanceof Error) throw passo
    return typeof passo === 'number' ? resposta(passo) : passo
  })
}

describe('comTentativas', () => {
  it('resposta boa na primeira volta sem esperar', async () => {
    const fazer = sequencia(200)
    const r = await comTentativas('MusicBrainz', fazer)
    expect(r.status).toBe(200)
    expect(fazer).toHaveBeenCalledTimes(1)
  })

  it('503 tenta de novo depois de 3 s × número da tentativa', async () => {
    const fazer = sequencia(503, 503, 200)
    const promessa = comTentativas('MusicBrainz', fazer)

    await vi.advanceTimersByTimeAsync(2999)
    expect(fazer).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1) // 3 s depois da 1ª
    expect(fazer).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(5999)
    expect(fazer).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1) // 6 s depois da 2ª
    expect(fazer).toHaveBeenCalledTimes(3)

    expect((await promessa).status).toBe(200)
  })

  it('usa o Retry-After em segundos quando ele vem', async () => {
    const fazer = sequencia(resposta(429, { 'Retry-After': '10' }), 200)
    const promessa = comTentativas('ListenBrainz', fazer)

    await vi.advanceTimersByTimeAsync(9999)
    expect(fazer).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect((await promessa).status).toBe(200)
  })

  it('usa o Retry-After em forma de data', async () => {
    // A data HTTP só tem segundos: o relógio começa num segundo exato.
    vi.setSystemTime(new Date('2026-12-08T12:00:00Z'))
    const daqui5s = new Date(Date.now() + 5000).toUTCString()
    const fazer = sequencia(resposta(503, { 'Retry-After': daqui5s }), 200)
    const promessa = comTentativas('MusicBrainz', fazer)

    await vi.advanceTimersByTimeAsync(4999)
    expect(fazer).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect((await promessa).status).toBe(200)
  })

  it('para em 4 tentativas e entrega o erro final com o status', async () => {
    const fazer = sequencia(503, 503, 503, 502)
    const promessa = comTentativas('MusicBrainz', fazer)
    const conferencia = expect(promessa).rejects.toMatchObject({
      tipo: 'fora',
      fonte: 'MusicBrainz',
      status: 502,
    })
    await vi.advanceTimersByTimeAsync(3000 + 6000 + 9000)
    await conferencia
    expect(fazer).toHaveBeenCalledTimes(4)
  })

  it('429 em todas as tentativas vira limite', async () => {
    const fazer = sequencia(429, 429, 429, 429)
    const promessa = comTentativas('ListenBrainz', fazer)
    const conferencia = expect(promessa).rejects.toMatchObject({
      tipo: 'limite',
    })
    await vi.advanceTimersByTimeAsync(18000)
    await conferencia
  })

  it('404 não tenta de novo', async () => {
    const fazer = sequencia(404)
    await expect(comTentativas('MusicBrainz', fazer)).rejects.toMatchObject({
      tipo: 'fora',
      status: 404,
    })
    expect(fazer).toHaveBeenCalledTimes(1)
  })

  it('erro de rede tenta de novo e, se persistir, vira sem-rede', async () => {
    const falha = () => new TypeError('Failed to fetch')
    const fazer = sequencia(falha(), falha(), falha(), falha())
    const promessa = comTentativas('Wikipedia', fazer)
    const conferencia = expect(promessa).rejects.toBeInstanceOf(ErroApi)
    await vi.advanceTimersByTimeAsync(18000)
    await conferencia
    await expect(promessa).rejects.toMatchObject({ tipo: 'sem-rede' })
    expect(fazer).toHaveBeenCalledTimes(4)
  })

  it('a rede que volta na segunda tentativa entrega a resposta', async () => {
    const fazer = sequencia(new TypeError('Failed to fetch'), 200)
    const promessa = comTentativas('Wikidata', fazer)
    await vi.advanceTimersByTimeAsync(3000)
    expect((await promessa).status).toBe(200)
  })

  it('sair da tela durante a espera cancela sem nova tentativa', async () => {
    const controle = new AbortController()
    const fazer = sequencia(503, 200)
    const promessa = comTentativas('MusicBrainz', fazer, {
      signal: controle.signal,
    })
    const conferencia = expect(promessa).rejects.toMatchObject({
      name: 'AbortError',
    })

    await vi.advanceTimersByTimeAsync(1000)
    controle.abort()
    await conferencia
    await vi.advanceTimersByTimeAsync(5000)
    expect(fazer).toHaveBeenCalledTimes(1)
  })
})
