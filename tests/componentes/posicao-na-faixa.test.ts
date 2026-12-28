import { expect, it } from 'vitest'
import { posicaoNaFaixa } from '../../src/componentes/posicaoNaFaixa'

const FAIXA = 390 / 228

it('numa foto em pé, só a altura se move, até o rosto ficar no meio', () => {
  // Aparecem 585 dos 1500 milésimos; o rosto, no meio da foto.
  const corte = { esquerda: 0, topo: 500, lado: 500, altura: 1500 }
  expect(posicaoNaFaixa(corte, FAIXA)).toBe('50% 50%')
})

it('um rosto no alto não puxa a foto para fora da faixa', () => {
  const corte = { esquerda: 200, topo: 0, lado: 400, altura: 1500 }
  expect(posicaoNaFaixa(corte, FAIXA)).toBe('50% 0%')
})

it('numa foto deitada, só os lados se movem', () => {
  const corte = { esquerda: 700, topo: 50, lado: 300, altura: 363 }
  expect(posicaoNaFaixa(corte, FAIXA)).toBe('100% 50%')
})
