import { describe, expect, it } from 'vitest'
import { criarClienteDeConsultas } from '../src/consultas'

describe('TanStack Query', () => {
  it('não tenta de novo: as novas tentativas já acontecem em src/api', () => {
    const opcoes = criarClienteDeConsultas().getDefaultOptions()
    expect(opcoes.queries?.retry).toBe(false)
    expect(opcoes.mutations?.retry).toBe(false)
  })
})
