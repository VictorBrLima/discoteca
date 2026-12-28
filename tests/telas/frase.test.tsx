import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Frase } from '../../src/telas/apresentacao/Frase'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** Os arcos da marca, com o trecho a essa distância do alto da janela. */
function arcosCom(top: number) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, top, 0, 0),
  )
  render(<Frase semMovimento={false} />)
  return screen
    .getByRole('img', { name: 'Discoteca' })
    .querySelector<SVGElement>('svg')!
}

// O Firefox recusa calc() sem unidade no tracejado: os círculos ficavam
// inteiros, sem giro à vista e sem virar semicírculo.
describe('A marca que chega rolando', () => {
  it('vem como disco, com uma fresta que deixa ver o giro', () => {
    expect(arcosCom(5000).style.strokeDasharray).toMatch(
      /^0\.92(00)?,? 0\.08(00)?$/,
    )
  })

  it('termina fechada em semicírculo', () => {
    expect(arcosCom(-5000).style.strokeDasharray).toMatch(
      /^0\.5(000)?,? 0\.5(000)?$/,
    )
  })
})
