import { describe, expect, it } from 'vitest'
import discografia from '../fixtures/musicbrainz/discografia-radiohead.json'
import {
  anoDe,
  dataCompleta,
  foiLancado,
  formatarData,
  ordenarPorData,
} from '../../src/dominio/datas'

describe('dataCompleta', () => {
  it('completa datas parciais para o primeiro dia', () => {
    expect(dataCompleta('1997')).toBe('1997-01-01')
    expect(dataCompleta('1997-06')).toBe('1997-06-01')
    expect(dataCompleta('1997-06-16')).toBe('1997-06-16')
  })

  it('sem data devolve null', () => {
    expect(dataCompleta('')).toBeNull()
    expect(dataCompleta(undefined)).toBeNull()
    expect(dataCompleta(null)).toBeNull()
  })
})

describe('anoDe', () => {
  it('lê o ano de data completa ou parcial', () => {
    expect(anoDe('1997-06-16')).toBe(1997)
    expect(anoDe('1997-06')).toBe(1997)
    expect(anoDe('1997')).toBe(1997)
  })

  it('sem data devolve null', () => {
    expect(anoDe('')).toBeNull()
    expect(anoDe(undefined)).toBeNull()
    expect(anoDe(null)).toBeNull()
  })
})

describe('ordenarPorData', () => {
  it('põe os discos de estúdio do Radiohead em ordem de lançamento', () => {
    const estudio = discografia['release-groups']
      .filter((g) => g['primary-type'] === 'Album')
      .filter((g) => g['secondary-types'].length === 0)
      .map((g) => ({ titulo: g.title, data: g['first-release-date'] }))

    expect(ordenarPorData(estudio).map((d) => d.titulo)).toEqual([
      'Pablo Honey',
      'The Bends',
      'OK Computer',
      'Kid A',
      'Amnesiac',
      'Hail to the Thief',
      'In Rainbows',
      'The King of Limbs',
      'A Moon Shaped Pool',
    ])
  })

  it('data parcial vem antes das datas completas do mesmo ano', () => {
    const discos = [
      { titulo: 'B', data: '1997-05-21' },
      { titulo: 'C', data: '1997-01' },
      { titulo: 'D', data: '1997' },
    ]
    expect(ordenarPorData(discos).map((d) => d.titulo)).toEqual(['C', 'D', 'B'])
  })

  it('empate de data: título em ordem alfabética, sem ligar para acento e caixa', () => {
    const discos = [
      { titulo: 'Zebra', data: '2000' },
      { titulo: 'élan', data: '2000-01-01' },
      { titulo: 'Amor', data: '2000' },
      { titulo: 'Eco', data: '2000' },
    ]
    expect(ordenarPorData(discos).map((d) => d.titulo)).toEqual([
      'Amor',
      'Eco',
      'élan',
      'Zebra',
    ])
  })

  it('discos sem data ficam no fim, também em ordem alfabética', () => {
    const discos = [
      { titulo: 'Sem data B', data: '' },
      { titulo: 'Novo', data: '2020' },
      { titulo: 'Sem data A' },
      { titulo: 'Velho', data: '1990' },
    ]
    expect(ordenarPorData(discos).map((d) => d.titulo)).toEqual([
      'Velho',
      'Novo',
      'Sem data A',
      'Sem data B',
    ])
  })

  it('não altera a lista recebida', () => {
    const discos = [
      { titulo: 'B', data: '2001' },
      { titulo: 'A', data: '2000' },
    ]
    ordenarPorData(discos)
    expect(discos.map((d) => d.titulo)).toEqual(['B', 'A'])
  })
})

describe('foiLancado', () => {
  const hoje = '2026-12-08'

  it('data até hoje já foi lançada', () => {
    expect(foiLancado('1997-05-21', hoje)).toBe(true)
    expect(foiLancado('2026-12-08', hoje)).toBe(true)
  })

  it('data depois de hoje ainda não foi lançada', () => {
    expect(foiLancado('2026-12-09', hoje)).toBe(false)
    expect(foiLancado('2027', hoje)).toBe(false)
  })

  it('data parcial vale o primeiro dia', () => {
    expect(foiLancado('2026-12', hoje)).toBe(true)
    expect(foiLancado('2026', hoje)).toBe(true)
  })

  it('sem data conta como lançado, para entrar no total', () => {
    expect(foiLancado('', hoje)).toBe(true)
    expect(foiLancado(undefined, hoje)).toBe(true)
  })
})

describe('formatarData', () => {
  it('mostra datas completas e parciais em pt-BR', () => {
    expect(formatarData('1997-06-16')).toBe('16 jun 1997')
    expect(formatarData('1997-07-01')).toBe('1 jul 1997')
    expect(formatarData('1997-12')).toBe('dez 1997')
    expect(formatarData('1997')).toBe('1997')
  })

  it('sem data mostra "data desconhecida"', () => {
    expect(formatarData('')).toBe('data desconhecida')
    expect(formatarData(undefined)).toBe('data desconhecida')
  })
})
