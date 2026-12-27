import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { guardarIntencao, recolherIntencao } from '../../src/conta/intencao'

const QA = ambienteDoModo('qa')
const PRD = ambienteDoModo('production')
const SEGUIR = { tipo: 'seguir' } as const
const TELA = '/artista/abc'

describe('intenção de quem ainda não tem conta (decisão 0070)', () => {
  beforeEach(() => {
    localStorage.clear()
    history.replaceState(null, '', '/discoteca/artista/abc?aba=x')
  })
  afterEach(() => history.replaceState(null, '', '/'))

  it('volta na mesma tela, uma vez só', () => {
    guardarIntencao(PRD, SEGUIR)
    expect(recolherIntencao(PRD, TELA)).toEqual(SEGUIR)
    expect(recolherIntencao(PRD, TELA)).toBeNull()
  })

  it('noutra tela, depois de uma hora ou noutro ambiente, não vale', () => {
    guardarIntencao(PRD, SEGUIR)
    expect(recolherIntencao(PRD, '/biblioteca')).toBeNull()
    expect(recolherIntencao(PRD, TELA)).toBeNull()
    guardarIntencao(PRD, SEGUIR, 0)
    expect(recolherIntencao(PRD, TELA, 61 * 60 * 1000)).toBeNull()
    guardarIntencao(PRD, SEGUIR)
    expect(recolherIntencao(QA, TELA)).toBeNull()
  })

  it('pedir a conta só para entrar esquece a anterior', () => {
    guardarIntencao(PRD, SEGUIR)
    guardarIntencao(PRD, undefined)
    expect(recolherIntencao(PRD, TELA)).toBeNull()
  })

  it('o guardado ilegível é ignorado', () => {
    localStorage.setItem('discoteca-prd-intencao', '{')
    expect(recolherIntencao(PRD, TELA)).toBeNull()
  })
})
