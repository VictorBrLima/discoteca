import { describe, expect, it } from 'vitest'
import { TRILHAS, trilhaPeloId } from '../../src/dados/trilhas/catalogo'
import {
  discosEmOrdem,
  nomeDaDecada,
  problemasDaTrilha,
  progressoDaTrilha,
  resumoDaTrilha,
  type Trilha,
} from '../../src/dominio/trilhas'

describe('catálogo das trilhas (decisão 0034)', () => {
  it('tem ao menos 22 trilhas, com ids únicos', () => {
    const ids = TRILHAS.map((t) => t.id)
    expect(ids.length).toBeGreaterThanOrEqual(22)
    expect(new Set(ids).size).toBe(ids.length)
    expect(trilhaPeloId('mpb')?.nome).toBe('MPB')
    expect(trilhaPeloId('nao-existe')).toBeUndefined()
  })

  it('intercala o Brasil e o mundo, porque o Início mostra só as primeiras', () => {
    expect(TRILHAS.slice(0, 4).map((t) => t.id)).toEqual([
      'mpb',
      'rock-alternativo',
      'samba',
      'pop',
    ])
  })

  it.each(TRILHAS.map((t) => [t.nome, t] as const))(
    '%s: todo disco tem os campos, a década certa e não se repete',
    (_, trilha) => {
      expect(problemasDaTrilha(trilha)).toEqual([])
      expect(trilha.discos.length).toBeGreaterThanOrEqual(15)
      expect(trilha.fontes.length).toBeGreaterThan(0)
    },
  )

  it('acusa o disco com a década errada e o repetido', () => {
    const disco = TRILHAS[0].discos[0]
    expect(
      problemasDaTrilha({
        ...TRILHAS[0],
        discos: [disco, { ...disco, decada: 1990 }],
      }),
    ).toEqual([
      `${disco.artista} — ${disco.titulo}: repetido`,
      `${disco.artista} — ${disco.titulo}: década 1990 não bate com ${disco.data}`,
    ])
  })
})

const disco = (albumId: string, data: string) => ({
  albumId,
  titulo: albumId,
  artista: 'x',
  artistaId: 'x',
  data,
  decada: Math.floor(Number(data.slice(0, 4)) / 10) * 10,
  subgenero: 's',
  porque: 'p',
  fonte: 'f',
})
const trilha: Trilha = {
  id: 't',
  nome: 'T',
  descricao: 'd',
  fontes: [],
  discos: [
    disco('c', '1991-09'),
    disco('a', '1983-04'),
    disco('b', '1989-04'),
    disco('d', '2001'),
  ],
}

describe('progressoDaTrilha', () => {
  it('agrupa por década, na ordem de lançamento', () => {
    expect(discosEmOrdem(trilha).map((d) => d.albumId)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ])
    const { decadas } = progressoDaTrilha(trilha, new Set(['b']))
    expect(decadas.map((d) => [d.decada, d.discos.length, d.ouvidos])).toEqual([
      [1980, 2, 1],
      [1990, 1, 0],
      [2000, 1, 0],
    ])
  })

  it('o próximo é o primeiro sem escuta; os tirados não contam', () => {
    const p = progressoDaTrilha(trilha, new Set(['a', 'd']), new Set(['b']))
    expect(p.proximo?.albumId).toBe('c')
    expect([p.ouvidos, p.total]).toEqual([2, 3])
    expect(p.escondidos.map((d) => d.albumId)).toEqual(['b'])
    expect(p.decadas[0].discos.map((d) => d.albumId)).toEqual(['a'])
  })

  it('com tudo ouvido, não há próximo', () => {
    const p = progressoDaTrilha(trilha, new Set(['a', 'b', 'c', 'd']))
    expect(p.proximo).toBeNull()
    expect(p.ouvidos).toBe(4)
  })
})

describe('textos', () => {
  it('nomeia as décadas', () => {
    expect(nomeDaDecada(1950)).toBe('Anos 50')
    expect(nomeDaDecada(1900)).toBe('Anos 1900')
    expect(nomeDaDecada(2000)).toBe('Anos 2000')
    expect(nomeDaDecada(2010)).toBe('Anos 2010')
  })

  it('resume a trilha', () => {
    expect(resumoDaTrilha(trilha)).toBe(
      '4 discos, dos anos\u00a080 aos anos\u00a02000',
    )
  })
})
