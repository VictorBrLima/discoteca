import { describe, expect, it } from 'vitest'
import type { Escuta } from '../../src/dados/banco'
import {
  artistasDeReferencia,
  artistasDosLancamentos,
  inicioDosLancamentos,
  ouvidosNesteDia,
  recomendar,
  ultimasResenhas,
} from '../../src/dominio/inicio'

let n = 0
const escuta = (
  artistaId: string,
  data: string,
  extra: { nota?: number; resenha?: string } = {},
): Escuta => ({
  id: `e${++n}`,
  albumId: `disco-${n}`,
  data,
  ...extra,
  retrato: {
    albumId: `disco-${n}`,
    titulo: `Disco ${n}`,
    artista: artistaId.toUpperCase(),
    artistaId,
    ano: 2000,
  },
  criadoEm: `2026-12-20T00:00:${String(n).padStart(2, '0')}.000Z`,
  alteradoEm: '2026-12-20T00:00:00.000Z',
})

describe('ultimasResenhas', () => {
  it('só as escutas com resenha, a mais nova primeiro', () => {
    const escutas = [
      escuta('a', '2026-01-01', { resenha: 'Velha.' }),
      escuta('b', '2026-03-01'),
      escuta('c', '2026-02-01', { resenha: 'Nova.' }),
      escuta('d', '2026-04-01', { resenha: '   ' }),
    ]
    expect(ultimasResenhas(escutas).map((e) => e.resenha)).toEqual([
      'Nova.',
      'Velha.',
    ])
    expect(ultimasResenhas(escutas, 1)).toHaveLength(1)
  })
})

describe('artistasDeReferencia', () => {
  it('nota alta primeiro, depois os ouvidos por último, sem repetir', () => {
    const escutas = [
      escuta('a', '2026-01-01', { nota: 5 }),
      escuta('b', '2026-03-01', { nota: 2 }),
      escuta('c', '2026-02-01', { nota: 4 }),
      escuta('a', '2026-04-01'),
      escuta('', '2026-05-01', { nota: 5 }),
    ]
    expect(artistasDeReferencia(escutas).map((a) => a.id)).toEqual([
      'c',
      'a',
      'b',
    ])
    expect(artistasDeReferencia(escutas, 1)).toEqual([{ id: 'c', nome: 'C' }])
  })

  it('só as 20 escutas mais novas contam', () => {
    const antiga = escuta('velho', '2020-01-01', { nota: 5 })
    const recentes = Array.from({ length: 20 }, (_, i) =>
      escuta('novo', `2026-01-${String(i + 1).padStart(2, '0')}`),
    )
    expect(
      artistasDeReferencia([antiga, ...recentes]).map((a) => a.id),
    ).toEqual(['novo'])
  })
})

describe('recomendar', () => {
  const radiohead = { id: 'r', nome: 'Radiohead' }
  const bjork = { id: 'b', nome: 'Björk' }
  const a = (id: string) => ({ id, nome: id })

  it('alterna as referências, sem os conhecidos e sem repetir', () => {
    expect(
      recomendar(
        [
          { referencia: radiohead, artistas: [a('muse'), a('b'), a('blur')] },
          { referencia: bjork, artistas: [a('muse'), a('sigur'), a('fka')] },
        ],
        new Set(['b']),
        4,
      ).map((r) => [r.artista.id, r.porque.nome]),
    ).toEqual([
      ['muse', 'Radiohead'],
      ['sigur', 'Björk'],
      ['blur', 'Radiohead'],
      ['fka', 'Björk'],
    ])
  })

  it('para quando acabam os parecidos', () => {
    expect(
      recomendar([{ referencia: radiohead, artistas: [a('muse')] }], new Set()),
    ).toHaveLength(1)
  })
})

describe('lançamentos', () => {
  it('jornadas e escutas, o mais recente primeiro, sem repetir', () => {
    expect(
      artistasDosLancamentos(
        [escuta('a', '2026-01-01'), escuta('b', '2026-02-01')],
        [{ artistaId: 'j' }, { artistaId: 'a' }],
      ),
    ).toEqual(['j', 'a', 'b'])
  })

  it('a janela começa 120 dias antes de hoje', () => {
    expect(inicioDosLancamentos('2026-12-21')).toBe('2026-08-23')
  })
})

describe('ouvidosNesteDia (decisão 0067)', () => {
  it('o mesmo dia em outros anos, o mais recente primeiro, sem repetir disco', () => {
    const antiga = escuta('a', '2023-12-26')
    const escutas = [
      antiga,
      { ...antiga, id: 'de novo', data: '2025-12-26' },
      escuta('b', '2024-12-26'),
      escuta('c', '2024-12-25'),
      escuta('d', '2026-12-26'),
      { ...escuta('e', ''), data: undefined },
    ]
    expect(
      ouvidosNesteDia(escutas, '2026-12-26').map((e) => [
        e.data,
        e.retrato.artistaId,
      ]),
    ).toEqual([
      ['2025-12-26', 'a'],
      ['2024-12-26', 'b'],
    ])
  })
})
