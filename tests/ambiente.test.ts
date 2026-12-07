import { describe, expect, it } from 'vitest'
import { ambienteDoModo, modosConhecidos } from '../src/ambiente'

describe('ambiente escolhido pelo modo do Vite', () => {
  it('publica o PRD em /discoteca/ e o QA em /discoteca/qa/', () => {
    expect(ambienteDoModo('production').base).toBe('/discoteca/')
    expect(ambienteDoModo('qa').base).toBe('/discoteca/qa/')
    expect(ambienteDoModo('development').base).toBe('/')
  })

  it('usa os nomes de banco de cada ambiente', () => {
    expect(ambienteDoModo('production')).toMatchObject({
      bancoUsuario: 'discoteca',
      bancoCache: 'discoteca-cache',
    })
    expect(ambienteDoModo('qa')).toMatchObject({
      bancoUsuario: 'discoteca-qa',
      bancoCache: 'discoteca-qa-cache',
    })
    expect(ambienteDoModo('development')).toMatchObject({
      bancoUsuario: 'discoteca-dev',
      bancoCache: 'discoteca-dev-cache',
    })
  })

  it('nunca mistura dados: nenhum banco se repete entre os ambientes (história 93)', () => {
    expect(modosConhecidos).toEqual(
      expect.arrayContaining(['development', 'qa', 'production']),
    )
    const bancos = modosConhecidos.flatMap((modo) => {
      const { bancoUsuario, bancoCache } = ambienteDoModo(modo)
      return [bancoUsuario, bancoCache]
    })
    expect(new Set(bancos).size).toBe(bancos.length)
  })

  it('mostra a faixa QA só no QA', () => {
    expect(ambienteDoModo('qa').faixaQA).toBe(true)
    expect(ambienteDoModo('production').faixaQA).toBe(false)
    expect(ambienteDoModo('development').faixaQA).toBe(false)
  })

  it('recusa um modo desconhecido, para um build mal configurado falhar cedo', () => {
    expect(() => ambienteDoModo('homologacao')).toThrow()
  })
})
