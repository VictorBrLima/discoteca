import { describe, expect, it } from 'vitest'
import okComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import blonde from '../fixtures/musicbrainz/edicoes-blonde.json'
import surferRosa from '../fixtures/musicbrainz/edicoes-surfer-rosa.json'
import koiNoYokan from '../fixtures/musicbrainz/edicoes-koi-no-yokan.json'
import { marcaDeReedicao } from '../../src/dominio/edicoes'
import type { EdicaoMB } from '../../src/api/musicbrainz'

const edicao = (title: string, date?: string, disambiguation?: string) => ({
  title,
  date,
  disambiguation,
})

/** Quantas edições do fixture recebem cada marca. */
function contarMarcas(edicoes: EdicaoMB[], anoDoAlbum: number) {
  const contagem: Record<string, number> = {}
  for (const e of edicoes) {
    const marca = marcaDeReedicao(e, anoDoAlbum) ?? 'sem marca'
    contagem[marca] = (contagem[marca] ?? 0) + 1
  }
  return contagem
}

const porId = (edicoes: EdicaoMB[], id: string) => {
  const achada = edicoes.find((e) => e.id === id)
  if (!achada) throw new Error(`edição ${id} não está no fixture`)
  return achada
}

describe('marcaDeReedicao (história 24)', () => {
  it('"remaster" no título ou na desambiguação é Remaster', () => {
    expect(marcaDeReedicao(edicao('Abbey Road (Remastered)'), 1969)).toBe(
      'Remaster',
    )
    expect(
      marcaDeReedicao(
        edicao('Surfer Rosa', '2007-05-29', '2007 remaster'),
        1988,
      ),
    ).toBe('Remaster')
  })

  it('Remaster vence Edição especial', () => {
    expect(
      marcaDeReedicao(edicao('Deluxe Edition', '1990', 'remastered'), 1990),
    ).toBe('Remaster')
  })

  it('deluxe, anniversary, bonus, edição e afins são Edição especial', () => {
    for (const titulo of [
      'Rumours (Deluxe)',
      'Expanded',
      'Special Edition',
      "Collector's Box",
      '50th Anniversary',
      'Edição comemorativa',
      'Bonus Tracks',
      'OK Computer OKNOTOK 1997 2017',
    ])
      expect(marcaDeReedicao(edicao(titulo, '1990'), 1990)).toBe(
        'Edição especial',
      )
  })

  it('mais de um ano depois do álbum é Reedição; até um ano, não', () => {
    expect(marcaDeReedicao(edicao('X', '1999'), 1997)).toBe('Reedição')
    expect(marcaDeReedicao(edicao('X', '1998-12-31'), 1997)).toBeNull()
    expect(marcaDeReedicao(edicao('X', '1997-06-16'), 1997)).toBeNull()
  })

  it('sem data da edição ou do álbum, não marca por data', () => {
    expect(marcaDeReedicao(edicao('X'), 1997)).toBeNull()
    expect(marcaDeReedicao(edicao('X', '2016'), null)).toBeNull()
  })

  describe('fixtures reais, um por caso do levantamento 0006', () => {
    it('OK Computer (link só em data posterior): trava o comportamento atual', () => {
      const edicoes = okComputer.releases as EdicaoMB[]
      // Comportamento atual, que a #2 vai corrigir: a edição digital de
      // 2016, a única sem marca no título que tem link do Spotify, sai como
      // "Reedição" só pela data.
      expect(
        marcaDeReedicao(
          porId(edicoes, '30702389-5c67-4438-9ea0-2351c8de0f1d'),
          1997,
        ),
      ).toBe('Reedição')
      expect(
        marcaDeReedicao(
          porId(edicoes, 'd7881c68-914a-4da3-8a7d-be89f0201307'),
          1997,
        ),
      ).toBe('Edição especial')
      expect(contarMarcas(edicoes, 1997)).toEqual({
        'sem marca': 17,
        Reedição: 13,
        'Edição especial': 9,
      })
    })

    it('OK Computer: repress de 1999 é Reedição e "special collector’s edition" é Edição especial', () => {
      const edicoes = okComputer.releases as EdicaoMB[]
      const repress = edicoes.find(
        (e) => e.disambiguation === 'repress, Sonopress',
      )
      const colecionador = edicoes.find(
        (e) => e.disambiguation === 'special collector’s edition',
      )
      expect(repress && marcaDeReedicao(repress, 1997)).toBe('Reedição')
      expect(colecionador && marcaDeReedicao(colecionador, 1997)).toBe(
        'Edição especial',
      )
    })

    it('Blonde (link na original): a edição com link não tem marca', () => {
      const edicoes = blonde.releases as EdicaoMB[]
      expect(
        marcaDeReedicao(
          porId(edicoes, '8294645a-f996-44b6-9060-7f189b9f59f3'),
          2016,
        ),
      ).toBeNull()
      expect(contarMarcas(edicoes, 2016)).toEqual({
        'sem marca': 4,
        Reedição: 1,
      })
    })

    it('Surfer Rosa (link só em remaster): a edição com link é Remaster', () => {
      const edicoes = surferRosa.releases as EdicaoMB[]
      expect(
        marcaDeReedicao(
          porId(edicoes, 'f4b8b745-995f-4fe7-aed9-ee4ed0146e31'),
          1988,
        ),
      ).toBe('Remaster')
      expect(contarMarcas(edicoes, 1988)).toEqual({
        'sem marca': 6,
        Reedição: 7,
        Remaster: 1,
      })
    })

    it('Koi no Yokan (sem link): nenhuma edição tem marca', () => {
      expect(contarMarcas(koiNoYokan.releases as EdicaoMB[], 2012)).toEqual({
        'sem marca': 6,
      })
    })
  })
})
