import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { guardarDestino, recolherDestino } from '../../src/conta/destino'

const QA = ambienteDoModo('qa')
const PRD = ambienteDoModo('production')
const ir = (endereco: string) => history.replaceState(null, '', endereco)
const agora = () => location.pathname + location.search

describe('destino do login (decisões 0058 e 0061)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => ir('/'))

  it('a volta do login recupera a rota e tira o código do endereço', () => {
    ir('/discoteca/album/abc?aba=critica')
    guardarDestino(PRD)
    ir('/discoteca/?code=xyz')
    recolherDestino(PRD)
    expect(agora()).toBe('/discoteca/album/abc?aba=critica')
    // Vale uma vez só.
    ir('/discoteca/?code=outro')
    recolherDestino(PRD)
    expect(agora()).toBe('/discoteca/')
  })

  it('o login que falha também volta à rota', () => {
    ir('/discoteca/qa/trilhas/mpb')
    guardarDestino(QA)
    ir('/discoteca/qa/?error=access_denied&error_description=nao')
    recolherDestino(QA)
    expect(agora()).toBe('/discoteca/qa/trilhas/mpb')
  })

  it('fora da volta do login, depois de uma hora ou noutro ambiente, não vale', () => {
    ir('/discoteca/album/abc')
    guardarDestino(PRD, 0)
    ir('/discoteca/')
    recolherDestino(PRD, 1)
    expect(agora()).toBe('/discoteca/')
    ir('/discoteca/qa/?code=xyz')
    recolherDestino(QA, 1)
    expect(agora()).toBe('/discoteca/qa/')
    ir('/discoteca/?code=xyz')
    recolherDestino(PRD, 2 * 60 * 60 * 1000)
    expect(agora()).toBe('/discoteca/')
  })

  it('uma rota que já veio no endereço fica, com a busca dela', () => {
    ir('/discoteca/album/abc')
    guardarDestino(PRD)
    ir('/discoteca/album/outro?edicao=e1&code=xyz')
    recolherDestino(PRD)
    expect(agora()).toBe('/discoteca/album/outro?edicao=e1')
  })

  it('o Início limpa a rota anterior', () => {
    ir('/discoteca/album/abc')
    guardarDestino(PRD)
    ir('/discoteca/')
    guardarDestino(PRD)
    expect(localStorage.length).toBe(0)
  })

  it('não sai do site, mesmo com o guardado trocado', () => {
    localStorage.setItem(
      'discoteca-prd-destino',
      JSON.stringify({ rota: '//outro.site/x', em: Date.now() }),
    )
    ir('/discoteca/?code=xyz')
    recolherDestino(PRD)
    expect(agora()).toBe('/discoteca/')
  })
})
