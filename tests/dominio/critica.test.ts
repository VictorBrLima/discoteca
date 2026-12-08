import { describe, expect, it } from 'vitest'
import {
  criticaEmEstrelas,
  estrelas,
  notaDe0a100,
} from '../../src/dominio/critica'

describe('notaDe0a100', () => {
  it('converte frações, com ponto ou vírgula', () => {
    expect(notaDe0a100('4/5')).toBe(80)
    expect(notaDe0a100('4.5/5')).toBe(90)
    expect(notaDe0a100('8,5/10')).toBe(85)
    expect(notaDe0a100(' 92 / 100 ')).toBe(92)
    expect(notaDe0a100('2/3')).toBe(67)
  })

  it('converte porcentagens', () => {
    expect(notaDe0a100('92%')).toBe(92)
    expect(notaDe0a100('87.6 %')).toBe(88)
  })

  it('converte notas em letra, em maiúscula ou minúscula', () => {
    expect(notaDe0a100('A+')).toBe(98)
    expect(notaDe0a100('A')).toBe(95)
    expect(notaDe0a100('b-')).toBe(80)
    expect(notaDe0a100('F')).toBe(40)
  })

  it('o sinal de menos Unicode vale como "-"', () => {
    expect(notaDe0a100('A−')).toBe(91)
    expect(notaDe0a100('B−')).toBe(80)
  })

  it('notas que não convertem devolvem null', () => {
    expect(notaDe0a100('5/5 stars')).toBeNull()
    expect(notaDe0a100('favorable')).toBeNull()
    expect(notaDe0a100('4/0')).toBeNull()
    expect(notaDe0a100('1.2.3/5')).toBeNull()
    expect(notaDe0a100('G')).toBeNull()
    expect(notaDe0a100('')).toBeNull()
  })

  it('resultado fora de 0 a 100 é inválido', () => {
    expect(notaDe0a100('6/5')).toBeNull()
    expect(notaDe0a100('120%')).toBeNull()
  })
})

describe('criticaEmEstrelas (história 57)', () => {
  it('média arredondada à dezena e dividida por 20, em meias estrelas', () => {
    // 90 e 83 dão 86,5, que arredonda para 90: 4,5 estrelas.
    expect(
      criticaEmEstrelas([
        { fonte: 'AllMusic', nota: '4.5/5' },
        { fonte: 'Pitchfork', nota: '8.3/10' },
      ]).estrelas,
    ).toBe(4.5)
    // 80 e 73 dão 76,5, que arredonda para 80: 4 estrelas.
    expect(
      criticaEmEstrelas([
        { fonte: 'A', nota: '4/5' },
        { fonte: 'B', nota: 'C' },
      ]).estrelas,
    ).toBe(4)
    expect(criticaEmEstrelas([{ fonte: 'A', nota: '100%' }]).estrelas).toBe(5)
    expect(criticaEmEstrelas([{ fonte: 'A', nota: '0/10' }]).estrelas).toBe(0)
  })

  it('notas que não convertem ficam fora da média e voltam no formato original', () => {
    const resultado = criticaEmEstrelas([
      { fonte: 'AllMusic', nota: '5/5' },
      { fonte: 'Rolling Stone', nota: '5/5 stars' },
    ])
    expect(resultado.estrelas).toBe(5)
    expect(resultado.notas).toEqual([
      { fonte: 'AllMusic', nota: '5/5', valor: 100 },
      { fonte: 'Rolling Stone', nota: '5/5 stars', valor: null },
    ])
  })

  it('sem nenhuma nota convertida, não há estrelas', () => {
    expect(criticaEmEstrelas([]).estrelas).toBeNull()
    expect(
      criticaEmEstrelas([{ fonte: 'A', nota: 'favorable' }]).estrelas,
    ).toBeNull()
  })
})

describe('estrelas', () => {
  it('4,5 vira quatro cheias e uma meia; o resto completa com vazias até 5', () => {
    expect(estrelas(4.5)).toEqual(['cheia', 'cheia', 'cheia', 'cheia', 'meia'])
    expect(estrelas(3)).toEqual(['cheia', 'cheia', 'cheia', 'vazia', 'vazia'])
    expect(estrelas(0.5)).toEqual(['meia', 'vazia', 'vazia', 'vazia', 'vazia'])
    expect(estrelas(0)).toEqual(['vazia', 'vazia', 'vazia', 'vazia', 'vazia'])
    expect(estrelas(5)).toEqual(['cheia', 'cheia', 'cheia', 'cheia', 'cheia'])
  })
})
