import { describe, expect, it } from 'vitest'
import { nomeDoGenero } from '../../src/dominio/generos'

describe('nomeDoGenero (decisão 0053)', () => {
  it('põe os comuns em português', () => {
    expect(nomeDoGenero('alternative rock')).toBe('rock alternativo')
    expect(nomeDoGenero('electronic')).toBe('eletrônica')
    expect(nomeDoGenero('alternative r&b')).toBe('R&B alternativo')
  })

  it('escreve as siglas em maiúsculas, só como palavra inteira', () => {
    expect(nomeDoGenero('idm')).toBe('IDM')
    expect(nomeDoGenero('uk garage')).toBe('UK garage')
    expect(nomeDoGenero('industrial')).toBe('industrial')
  })

  it('deixa como está o que não conhece', () => {
    expect(nomeDoGenero('britpop')).toBe('britpop')
  })
})
