import { describe, expect, it } from 'vitest'
import { posicionar } from '../../src/componentes/posicaoFlutuante'

const JANELA = { largura: 400, altura: 800 }
const PAINEL = { largura: 240, altura: 200 }

describe('posicionar', () => {
  it('abre embaixo do gatilho, alinhado à esquerda, com folga de 4px', () => {
    const gatilho = { top: 100, bottom: 132, left: 40 }

    expect(posicionar(gatilho, PAINEL, JANELA)).toEqual({ top: 136, left: 40 })
  })

  it('sem espaço embaixo, abre em cima', () => {
    const gatilho = { top: 700, bottom: 732, left: 40 }

    expect(posicionar(gatilho, PAINEL, JANELA)).toEqual({ top: 496, left: 40 })
  })

  it('sem espaço embaixo nem em cima, fica embaixo, onde a página rola', () => {
    const gatilho = { top: 150, bottom: 182, left: 40 }

    expect(posicionar(gatilho, PAINEL, { largura: 400, altura: 300 })).toEqual({
      top: 186,
      left: 40,
    })
  })

  it('não passa da borda direita da janela nem da esquerda', () => {
    expect(
      posicionar({ top: 100, bottom: 132, left: 300 }, PAINEL, JANELA).left,
    ).toBe(152)
    expect(
      posicionar({ top: 100, bottom: 132, left: -20 }, PAINEL, JANELA).left,
    ).toBe(8)
  })
})
