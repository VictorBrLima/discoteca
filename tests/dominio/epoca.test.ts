import { describe, expect, it } from 'vitest'
import type { RelacaoDoArtistaMB } from '../../src/dominio/artista'
import {
  discoAnterior,
  faltamDatas,
  formacaoNaData,
  mudancasDesde,
} from '../../src/dominio/epoca'
import radiohead from '../fixtures/musicbrainz/artista-radiohead.json'

const integrante = (
  nome: string,
  begin: string | null,
  end: string | null = null,
  resto: Partial<RelacaoDoArtistaMB> = {},
): RelacaoDoArtistaMB => ({
  type: 'member of band',
  direction: 'backward',
  artist: { id: nome, name: nome },
  begin,
  end,
  ended: end !== null,
  ...resto,
})

// Foo Fighters, em resumo.
const BANDA = [
  integrante('Dave', '1994'),
  integrante('William', '1995', '1997-03'),
  integrante('Pat', '1995', '1997-09'),
  integrante('Pat', '2010'),
  integrante('Taylor', '1997-04', '2022-03-25'),
]

describe('formacaoNaData (história 55)', () => {
  it('quem estava na banda no dia, com as passagens de cada um', () => {
    expect(formacaoNaData(BANDA, '1997-05-20')).toEqual([
      'Dave',
      'Pat',
      'Taylor',
    ])
    expect(formacaoNaData(BANDA, '2005-06-14')).toEqual(['Dave', 'Taylor'])
    expect(formacaoNaData(BANDA, '2011-04-12')).toEqual([
      'Dave',
      'Pat',
      'Taylor',
    ])
  })

  it('só o ano em comum basta: quem saiu em 1997 está num disco de 1997', () => {
    expect(formacaoNaData(BANDA, '1997')).toContain('William')
  })

  it('sem datas fica fora, e a formação avisa que falta gente', () => {
    const banda = [...BANDA, integrante('Franz', null)]
    expect(formacaoNaData(banda, '2005')).not.toContain('Franz')
    expect(faltamDatas(banda)).toBe(true)
    expect(faltamDatas(BANDA)).toBe(false)
  })

  it('saiu, mas ninguém sabe quando: fora', () => {
    const banda = [integrante('Ana', '1990', null, { ended: true })]
    expect(formacaoNaData(banda, '1995')).toEqual([])
    expect(faltamDatas(banda)).toBe(true)
  })

  it('Radiohead: sem datas, mas "original" desde o começo', () => {
    expect(formacaoNaData(radiohead.relations, '1997-05-21')).toEqual([
      'Colin Greenwood',
      'Ed O’Brien',
      'Jonny Greenwood',
      'Philip Selway',
      'Thom Yorke',
    ])
    expect(faltamDatas(radiohead.relations)).toBe(false)
  })
})

describe('mudancasDesde (história 55)', () => {
  it('anos de intervalo, quem entrou e quem saiu', () => {
    expect(mudancasDesde(BANDA, '1995-07-04', '1997-05-20')).toEqual({
      anos: 2,
      entrou: ['Taylor'],
      saiu: ['William'],
    })
  })
})

describe('discoAnterior (história 55)', () => {
  const disco = (id: string, data: string | null) => ({ id, titulo: id, data })
  const DISCOS = [disco('c', '1997'), disco('a', '1993'), disco('b', '1995')]

  it('o de antes, em ordem de lançamento; o primeiro não tem', () => {
    expect(discoAnterior(DISCOS, disco('c', '1997'))?.id).toBe('b')
    expect(discoAnterior(DISCOS, disco('a', '1993'))).toBeUndefined()
  })

  it('um disco fora da lista: o último lançado antes dele', () => {
    expect(discoAnterior(DISCOS, disco('ep', '1996-02'))?.id).toBe('b')
    expect(discoAnterior(DISCOS, disco('ep', null))).toBeUndefined()
  })
})
