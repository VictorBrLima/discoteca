import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { guardarDestino, recolherDestino } from '../../src/conta/destino'

const QA = ambienteDoModo('qa')
const PRD = ambienteDoModo('production')
const ir = (endereco: string) => history.replaceState(null, '', endereco)

describe('destino do login (decisão 0058)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => ir('/'))

  it('a volta do login recupera a rota e mantém o código', () => {
    ir('/#/album/abc')
    guardarDestino(PRD)
    ir('/?code=xyz')
    recolherDestino(PRD)
    expect(location.hash).toBe('#/album/abc')
    expect(location.search).toBe('?code=xyz')
    // Vale uma vez só.
    ir('/?code=outro')
    recolherDestino(PRD)
    expect(location.hash).toBe('')
  })

  it('o login que falha também volta à rota', () => {
    ir('/#/trilhas/mpb')
    guardarDestino(PRD)
    ir('/?error=access_denied')
    recolherDestino(PRD)
    expect(location.hash).toBe('#/trilhas/mpb')
  })

  it('fora da volta do login, depois de uma hora ou noutro ambiente, não mexe', () => {
    ir('/#/album/abc')
    guardarDestino(PRD, 0)
    ir('/')
    recolherDestino(PRD, 1)
    expect(location.hash).toBe('')
    ir('/?code=xyz')
    recolherDestino(QA, 1)
    expect(location.hash).toBe('')
    recolherDestino(PRD, 2 * 60 * 60 * 1000)
    expect(location.hash).toBe('')
  })

  it('só guarda rotas do app, e o Início limpa a anterior', () => {
    ir('/#/album/abc')
    guardarDestino(PRD)
    ir('/#/')
    guardarDestino(PRD)
    expect(localStorage.length).toBe(0)
    ir('/#error=x')
    guardarDestino(PRD)
    expect(localStorage.length).toBe(0)
  })
})
