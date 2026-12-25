import { describe, expect, it } from 'vitest'
import {
  nomeDoArquivo,
  quebrarEmLinhas,
  tamanhoQueCabe,
} from '../../src/dominio/cartaz'

/** Cada letra com um de largura. */
const medir = (t: string) => t.length

describe('texto da imagem para compartilhar (decisão 0062)', () => {
  it('quebra entre as palavras e nos parágrafos', () => {
    expect(quebrarEmLinhas('um dois três\n\nquatro', 8, medir, 5)).toEqual([
      'um dois',
      'três',
      'quatro',
    ])
  })

  it('o que não cabe termina em reticências, sem a pontuação do fim', () => {
    expect(quebrarEmLinhas('um dois. três quatro', 8, medir, 1)).toEqual([
      'um dois…',
    ])
    expect(quebrarEmLinhas('abcdefgh ijk', 8, medir, 1)).toEqual(['abcdefg…'])
  })

  it('parte uma palavra maior que a linha', () => {
    expect(quebrarEmLinhas('abcdefghij', 4, medir, 5)).toEqual([
      'abcd',
      'efgh',
      'ij',
    ])
  })

  it('escolhe o maior tamanho que cabe, sem partir palavra', () => {
    const medirEm = (tamanho: number) => (t: string) => t.length * tamanho
    expect(tamanhoQueCabe('OK Computer', [3, 2, 1], 16, medirEm, 2)).toEqual({
      tamanho: 2,
      linhas: ['OK', 'Computer'],
    })
    expect(tamanhoQueCabe('Impronunciável', [3, 2], 10, medirEm, 1)).toEqual({
      tamanho: 2,
      linhas: ['Impr…'],
    })
  })

  it('o arquivo leva o nome do disco', () => {
    expect(nomeDoArquivo('Construção')).toBe('construcao.png')
    expect(nomeDoArquivo('★')).toBe('disco.png')
  })
})
