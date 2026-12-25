import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Fila, type OpcoesDaVez } from '../../src/api/fila'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(0)
})
afterEach(() => {
  vi.useRealTimers()
})

/** Põe pedidos na fila e anota quando cada um foi liberado. */
function registro(fila: Fila) {
  const liberados: Array<[string, number]> = []
  const pedir = (nome: string, opcoes: OpcoesDaVez = {}) => {
    const vez = fila.vez(opcoes)
    vez.then(
      () => liberados.push([nome, Date.now()]),
      () => {},
    )
    return vez
  }
  return { liberados, pedir }
}

describe('Fila', () => {
  it('libera no máximo um pedido por segundo', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    pedir('a')
    pedir('b')
    pedir('c')
    await vi.advanceTimersByTimeAsync(2500)
    expect(liberados).toEqual([
      ['a', 0],
      ['b', 1000],
      ['c', 2000],
    ])
  })

  it('depois de um tempo parada, o próximo pedido sai na hora', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    pedir('a')
    await vi.advanceTimersByTimeAsync(5000)
    pedir('b')
    await vi.advanceTimersByTimeAsync(0)
    expect(liberados).toEqual([
      ['a', 0],
      ['b', 5000],
    ])
  })

  it('prioridade alta passa à frente das baixas que esperam', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    pedir('pré-carga 1', { prioridade: 'baixa' })
    pedir('pré-carga 2', { prioridade: 'baixa' })
    pedir('pré-carga 3', { prioridade: 'baixa' })
    await vi.advanceTimersByTimeAsync(100)
    pedir('tela visível', { prioridade: 'alta' })
    await vi.advanceTimersByTimeAsync(3000)
    expect(liberados.map(([nome]) => nome)).toEqual([
      'pré-carga 1',
      'tela visível',
      'pré-carga 2',
      'pré-carga 3',
    ])
  })

  it('a ociosa só sai quando não há mais ninguém', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    pedir('talvez abra 1', { prioridade: 'ociosa' })
    pedir('talvez abra 2', { prioridade: 'ociosa' })
    await vi.advanceTimersByTimeAsync(100)
    pedir('completa a tela', { prioridade: 'baixa' })
    pedir('tela visível')
    await vi.advanceTimersByTimeAsync(3000)
    expect(liberados.map(([nome]) => nome)).toEqual([
      'talvez abra 1',
      'tela visível',
      'completa a tela',
      'talvez abra 2',
    ])
  })

  it('pedido de quem saiu da tela sai da fila sem gastar a vez', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    const controle = new AbortController()
    pedir('a')
    const cancelado = pedir('saiu da tela', { signal: controle.signal })
    pedir('c')
    const conferencia = expect(cancelado).rejects.toMatchObject({
      name: 'AbortError',
    })

    await vi.advanceTimersByTimeAsync(500)
    controle.abort()
    await conferencia
    await vi.advanceTimersByTimeAsync(2000)
    expect(liberados).toEqual([
      ['a', 0],
      ['c', 1000],
    ])
  })

  it('sinal já cancelado é recusado na entrada', async () => {
    const fila = new Fila(1000)
    await expect(
      fila.vez({ signal: AbortSignal.abort() }),
    ).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('busca nova descarta as buscas antigas que ainda esperam', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    pedir('discografia')
    const r = pedir('busca "r"', { grupo: 'busca' })
    const ra = pedir('busca "ra"', { grupo: 'busca' })
    pedir('busca "rad"', { grupo: 'busca' })

    await expect(r).rejects.toMatchObject({ name: 'AbortError' })
    await expect(ra).rejects.toMatchObject({ name: 'AbortError' })
    await vi.advanceTimersByTimeAsync(2000)
    expect(liberados).toEqual([
      ['discografia', 0],
      ['busca "rad"', 1000],
    ])
  })

  it('a busca já liberada não é descartada pela seguinte', async () => {
    const { liberados, pedir } = registro(new Fila(1000))
    const primeira = pedir('busca "r"', { grupo: 'busca' })
    await vi.advanceTimersByTimeAsync(0)
    pedir('busca "ra"', { grupo: 'busca' })
    await expect(primeira).resolves.toBeUndefined()
    await vi.advanceTimersByTimeAsync(1000)
    expect(liberados.map(([nome]) => nome)).toEqual(['busca "r"', 'busca "ra"'])
  })
})
