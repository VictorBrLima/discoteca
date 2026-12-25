import { describe, expect, it } from 'vitest'
import type { Escuta } from '../../src/dados/banco'
import {
  anosDoDiario,
  distribuicaoDasNotas,
  mesesDoDiario,
} from '../../src/dominio/diario'

let n = 0
const escuta = (albumId: string, data: string, nota?: number): Escuta => ({
  id: `e${++n}`,
  albumId,
  data,
  ...(nota === undefined ? {} : { nota }),
  retrato: {
    albumId,
    titulo: albumId,
    artista: 'A',
    artistaId: 'a',
    ano: 1997,
  },
  criadoEm: `2026-12-20T00:00:${String(n).padStart(2, '0')}.000Z`,
  alteradoEm: '2026-12-20T00:00:00.000Z',
})
const ESCUTAS = [
  escuta('ok', '2025-03-02', 4),
  escuta('kid', '2026-12-01', 5),
  escuta('ok', '2026-12-10', 4.5),
  escuta('bends', '2026-11-30'),
]

describe('mesesDoDiario (histórias 81 e 82)', () => {
  it('da mais recente à mais antiga, por mês, com as reescutas marcadas', () => {
    expect(
      mesesDoDiario(ESCUTAS).map((m) => [
        m.nome,
        m.escutas.map((e) => [e.escuta.albumId, e.primeira]),
      ]),
    ).toEqual([
      [
        'dezembro de 2026',
        [
          ['ok', false],
          ['kid', true],
        ],
      ],
      ['novembro de 2026', [['bends', true]]],
      ['março de 2025', [['ok', true]]],
    ])
  })

  it('por ano: a reescuta continua reescuta com a primeira noutro ano', () => {
    const meses = mesesDoDiario(ESCUTAS, '2026')
    expect(meses.map((m) => m.mes)).toEqual(['2026-12', '2026-11'])
    expect(meses[0].escutas[0].primeira).toBe(false)
  })

  it('os anos com escuta e quantas há em cada um', () => {
    expect(anosDoDiario(ESCUTAS)).toEqual([
      { ano: '2026', quantas: 3 },
      { ano: '2025', quantas: 1 },
    ])
  })
})

describe('distribuicaoDasNotas (história 83)', () => {
  it('as dez notas, a média e quantas ficaram sem nota', () => {
    const { notas, media, semNota } = distribuicaoDasNotas(ESCUTAS)
    expect(notas.map((x) => x.nota)).toEqual([
      0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5,
    ])
    expect(notas.map((x) => x.quantas)).toEqual([0, 0, 0, 0, 0, 0, 0, 1, 1, 1])
    expect(media).toBe(4.5)
    expect(semNota).toBe(1)
  })

  it('o 0 antigo continua contado, numa coluna a mais', () => {
    const { notas, media } = distribuicaoDasNotas([
      ...ESCUTAS,
      escuta('zero', '2026-01-01', 0),
    ])
    expect(notas).toHaveLength(11)
    expect(notas[0]).toEqual({ nota: 0, quantas: 1 })
    expect(media).toBe(3.4)
  })

  it('sem nenhuma nota, sem média', () => {
    expect(distribuicaoDasNotas([]).media).toBeNull()
  })
})
