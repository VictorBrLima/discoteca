import { describe, expect, it } from 'vitest'
import {
  corDaCapa,
  gradeDasCapas,
  luminancia,
  nomeDoArquivo,
  quebrarEmLinhas,
  tamanhoQueCabe,
  textoNaAltura,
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

describe('texto na altura (decisão 0094)', () => {
  const medirEm = (tamanho: number) => (t: string) => t.length * tamanho

  it('usa o maior tamanho em que o texto inteiro cabe', () => {
    expect(textoNaAltura('um dois três', [4, 2], 16, 8, 1, medirEm)).toEqual({
      tamanho: 2,
      linhas: ['um dois', 'três'],
    })
  })

  it('no menor, o que não cabe vira reticências', () => {
    const { linhas } = textoNaAltura(
      'um dois três quatro',
      [2],
      16,
      4,
      1,
      medirEm,
    )
    expect(linhas).toEqual(['um dois', 'três…'])
  })
})

describe('cor da capa (decisão 0094)', () => {
  const pontos = (...cores: [number, [number, number, number]][]) =>
    cores.flatMap(([vezes, cor]) =>
      Array.from({ length: vezes }, () => [...cor, 255]).flat(),
    )

  it('é a que mais aparece, sem contar cinza, preto e branco', () => {
    const cor = corDaCapa(
      pontos([60, [250, 250, 250]], [30, [150, 10, 20]], [10, [20, 40, 160]]),
    )
    expect(cor).toEqual([150, 10, 20])
  })

  it('uma cor clara escurece até o texto creme se ler nela', () => {
    const cor = corDaCapa(pontos([10, [255, 220, 0]]))!
    // #f2efe8 tem luminância 0,86.
    expect((0.86 + 0.05) / (luminancia(cor) + 0.05)).toBeGreaterThan(5)
    expect(cor[0]).toBeGreaterThan(cor[2])
  })

  it('uma capa em preto e branco não tem cor', () => {
    expect(corDaCapa(pontos([199, [90, 90, 90]], [1, [200, 0, 0]]))).toBeNull()
  })
})

describe('as capas do cartaz da jornada (decisão 0107)', () => {
  it('oito em duas fileiras de quatro; quatro, em duas de duas', () => {
    expect(gradeDasCapas(8, 400, 400, 0)).toEqual({
      colunas: 4,
      linhas: 2,
      lado: 100,
      capas: 8,
    })
    expect(gradeDasCapas(4, 400, 400, 0)).toMatchObject({
      colunas: 2,
      linhas: 2,
    })
  })

  it('encolhe até caberem todas; depois, mostra as que cabem', () => {
    expect(gradeDasCapas(20, 400, 300, 0)).toMatchObject({
      colunas: 6,
      linhas: 4,
      capas: 20,
    })
    expect(gradeDasCapas(100, 400, 300, 0)).toMatchObject({
      colunas: 8,
      linhas: 6,
      capas: 48,
    })
  })
})
