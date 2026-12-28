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
    ['Australian drum & bass', 'drum and bass, da Austrália'],
    [
      'US art rock/post‐punk band',
      'banda de art rock e post-punk, dos Estados Unidos',
    ],
    ['US singer and actress', 'canta e atua, dos Estados Unidos'],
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

  it('o gênero não vira objeto de quem atua ou dança', () => {
    expect(emPortugues('US pop singer and actress')).toBeUndefined()
  })

  it('esconde o que não entende, sem traduzir pela metade (decisão 0098)', () => {
    for (const livre of [
      'of Example & Sons',
      'formerly of The Example',
      'American classical pianist',
      'singer from the band Example',
      'constructor',
      'brazilian singer, "A Voz" do cantor',
      '',
    ])
      expect(emPortugues(livre)).toBeUndefined()
  })

  it('o que já veio em português e os nomes próprios ficam como estão', () => {
    for (const pronta of ['dupla sertaneja', 'cantora brasileira', 'BTS'])
      expect(emPortugues(pronta)).toBe(pronta)
  })

  it('traduz as frases livres do índice, sem a fórmula', () => {
    expect(emPortugues('1980s–1990s US grunge band')).toBe(
      'banda de grunge dos anos 80 e 90',
    )
    expect(emPortugues('of Simon & Garfunkel')).toBe('do Simon & Garfunkel')
    expect(emPortugues('underground hip‐hop duo Madlib and MF DOOM')).toBe(
      'duo de hip-hop underground, Madlib e MF DOOM',
    )
  })
})
