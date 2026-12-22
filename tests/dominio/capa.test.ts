import { describe, expect, it } from 'vitest'
import { iniciais, matiz } from '../../src/dominio/capa'

describe('iniciais (história 25)', () => {
  it('a primeira letra das duas primeiras palavras, em maiúscula', () => {
    expect(iniciais('OK Computer')).toBe('OC')
    expect(iniciais('Kid A')).toBe('KA')
    expect(iniciais('Hail to the Thief')).toBe('HT')
    expect(iniciais('élan vital')).toBe('ÉV')
  })

  it('ignora pontuação e símbolos', () => {
    expect(iniciais('(What’s the Story) Morning Glory?')).toBe('WT')
    expect(iniciais('Mne$i@¢')).toBe('M')
    expect(iniciais('Jay-Z')).toBe('J')
    expect(iniciais('1989')).toBe('1')
  })

  it('sem letra nem número, vira ♪', () => {
    expect(iniciais('!!!')).toBe('♪')
    expect(iniciais('')).toBe('♪')
  })
})

describe('matiz (história 25)', () => {
  it('OK Computer tem matiz 223, Kid A 47 e élan vital 284, como no protótipo', () => {
    // Valores do `hue` do protótipo (prototipo/discoteca.html) rodado sobre
    // estes títulos: a capa gerada mantém a mesma cor de antes.
    expect(matiz('OK Computer')).toBe(223)
    expect(matiz('Kid A')).toBe(47)
    expect(matiz('élan vital')).toBe(284)
  })

  it('fica entre 0 e 359', () => {
    for (const titulo of ['', 'A', 'Unplugged: The Complete Acoustic Sessions'])
      expect(matiz(titulo)).toSatisfy(
        (h: number) => Number.isInteger(h) && h >= 0 && h < 360,
      )
  })
})
