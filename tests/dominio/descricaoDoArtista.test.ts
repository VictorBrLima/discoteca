import { describe, expect, it } from 'vitest'
import { descricaoDoArtistaNaBusca as emPortugues } from '../../src/dominio/descricaoDoArtista'

describe('descricaoDoArtistaNaBusca (decisão 0075)', () => {
  it.each([
    [
      'US alternative rock band',
      'banda de rock alternativo, dos Estados Unidos',
    ],
    ['English singer‐songwriter', 'canta e compõe, da Inglaterra'],
    ['Barbadian R&B/pop singer', 'canta R&B e pop, de Barbados'],
    ['Northern Irish rock band', 'banda de rock, da Irlanda do Norte'],
    [
      'US rapper, singer, songwriter, and producer',
      'rapper que canta, compõe e produz, dos Estados Unidos',
    ],
    ['UK electronic music group', 'grupo de música eletrônica, do Reino Unido'],
    ['GB | trip-hop', 'trip-hop, do Reino Unido'],
  ])('traduz a fórmula: %s', (original, traduzida) => {
    expect(emPortugues(original)).toBe(traduzida)
  })

  it('guarda o nome próprio, o lugar e o nome antigo', () => {
    expect(emPortugues('Swedish singer and songwriter Robin Carlsson')).toBe(
      'Robin Carlsson, canta e compõe, da Suécia',
    )
    expect(emPortugues('US thrash metal band from Oakland, CA')).toBe(
      'banda de thrash metal, de Oakland, CA',
    )
    expect(emPortugues('formerly Kanye West')).toBe('antes Kanye West')
  })

  it('não repete a linha de baixo', () => {
    expect(emPortugues('Swedish rock band', 'Suécia • Banda')).toBe(
      'banda de rock',
    )
    expect(emPortugues('UK band', 'Reino Unido • Banda')).toBeUndefined()
    expect(emPortugues('Spanish singer', 'Espanha • Artista solo')).toBe(
      undefined,
    )
  })

  it('deixa inteiro o que não entende, sem traduzir pela metade', () => {
    for (const livre of [
      '1980s–1990s US grunge band',
      'of Simon & Garfunkel',
      'BTS',
      'formerly of Genesis',
      'American classical pianist',
      'South Korean rapper, from BTS',
      'band led by the eponymous singer',
      'constructor',
      '',
    ])
      expect(emPortugues(livre)).toBe(livre)
  })
})
