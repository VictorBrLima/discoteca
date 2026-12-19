import { describe, expect, it } from 'vitest'
import artista from '../fixtures/musicbrainz/artista-radiohead.json'
import busca from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import { gruposDaRadiohead as discografia } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import { normalizar } from '../../src/dominio/texto'

/** Um nome que aparece na resposta gravada, para o caso usar o dado real. */
function daFixture(fixture: unknown, nome: string): string {
  if (!JSON.stringify(fixture).includes(JSON.stringify(nome)))
    throw new Error(`"${nome}" não está na fixture`)
  return nome
}

describe('normalizar', () => {
  it('"Beyoncé" vira "beyonce" (caso de aceite da busca)', () => {
    expect(normalizar('Beyoncé')).toBe('beyonce')
  })

  it('tira acentos e til: "São Paulo" vira "sao paulo"', () => {
    expect(normalizar(daFixture(busca, 'São Paulo'))).toBe('sao paulo')
  })

  it('apóstrofo some, reto ou curvo: "Ed O’Brien" vira "ed obrien"', () => {
    expect(normalizar(daFixture(artista, 'Ed O’Brien'))).toBe('ed obrien')
    expect(normalizar("Guns N' Roses")).toBe('guns n roses')
  })

  it('ponto some: "R.E.M." vira "rem"', () => {
    expect(normalizar('R.E.M.')).toBe('rem')
  })

  it('a outra pontuação separa palavras', () => {
    expect(normalizar('AC/DC')).toBe('ac dc')
    expect(normalizar(daFixture(busca, 'Radiohead & Thom Yorke'))).toBe(
      'radiohead thom yorke',
    )
    // Hífen Unicode (U+2010), dois-pontos e vírgula no mesmo título.
    expect(
      normalizar(daFixture(discografia, '2016‐05‐27: Roundhouse, London, UK')),
    ).toBe('2016 05 27 roundhouse london uk')
    expect(normalizar('Vol. 1')).toBe('vol 1')
  })

  it('espaços repetidos e nas pontas somem', () => {
    expect(normalizar('  Kid   A ')).toBe('kid a')
  })

  it('letras de outros alfabetos ficam como estão', () => {
    expect(normalizar(daFixture(busca, '电台司令'))).toBe('电台司令')
    expect(normalizar(daFixture(busca, 'レディオヘッド'))).toBe(
      'レディオヘッド',
    )
  })

  // Letras próprias, que a decomposição não separa em letra + acento.
  // Os três primeiros nomes estão no índice gerado em 15 dez 2026.
  it('letras como ø, æ e ß viram as letras simples que se digitam', () => {
    expect(normalizar('MØ')).toBe('mo')
    expect(normalizar('Ænima')).toBe('aenima')
    expect(normalizar('Ágætis byrjun')).toBe('agaetis byrjun')
    expect(normalizar('Œuvre')).toBe('oeuvre')
    expect(normalizar('Straße')).toBe('strasse')
    expect(normalizar('Łódź')).toBe('lodz')
    expect(normalizar('Đorđe')).toBe('dorde')
    expect(normalizar('Þórir Guðmundsson')).toBe('thorir gudmundsson')
    expect(normalizar('Işık')).toBe('isik')
  })
})
