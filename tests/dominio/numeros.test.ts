import { describe, expect, it } from 'vitest'
import type { Escuta } from '../../src/dados/banco'
import {
  anosComEscuta,
  decadas,
  discosPorAno,
  discosPorMes,
  formatarTempo,
  retrospectiva,
  ritmoSemanal,
  tempoOuvido,
  type Duracao,
} from '../../src/dominio/numeros'

const escuta = (
  albumId: string,
  data: string,
  {
    nota,
    resenha,
    ano = 1997,
    artistaId = 'rh',
    artista = 'Radiohead',
    criadoEm = `${data}T12:00:00Z`,
  }: {
    nota?: number
    resenha?: string
    ano?: number | null
    artistaId?: string
    artista?: string
    criadoEm?: string
  } = {},
): Escuta => ({
  id: `${albumId}-${data}-${criadoEm}`,
  albumId,
  data,
  ...(nota === undefined ? {} : { nota }),
  ...(resenha === undefined ? {} : { resenha }),
  retrato: { albumId, titulo: albumId, artista, artistaId, ano },
  criadoEm,
  alteradoEm: criadoEm,
})

describe('discos já conhecidos, sem data (decisão 0051)', () => {
  const { data: _data, ...semData } = escuta('x', '2020-01-01', {
    artistaId: 'pj',
  })
  const todas = [semData, escuta('y', '2026-02-01', { artistaId: 'pj' })]

  it('ficam fora dos anos e das contas', () => {
    expect(anosComEscuta(todas)).toEqual([2026])
    expect(discosPorAno(todas)).toEqual([
      { chave: '2026', discos: 1, escutas: 1 },
    ])
  })

  it('o artista já conhecido não é novo na Retrospectiva', () => {
    expect(retrospectiva(todas, 2026).artistasNovos).toEqual([])
    expect(retrospectiva(todas, 2026).escutas).toBe(1)
  })
})

describe('Seus números (F3-1)', () => {
  const escutas = [
    escuta('a', '2024-05-01'),
    escuta('a', '2026-01-10'),
    escuta('b', '2026-01-20'),
    escuta('a', '2026-03-02'),
  ]

  it('os anos vêm do mais recente', () => {
    expect(anosComEscuta(escutas)).toEqual([2026, 2024])
  })

  it('12 meses, com discos distintos e escutas', () => {
    const meses = discosPorMes(escutas, 2026)
    expect(meses).toHaveLength(12)
    expect(meses[0]).toEqual({ chave: '2026-01', discos: 2, escutas: 2 })
    expect(meses[1]).toEqual({ chave: '2026-02', discos: 0, escutas: 0 })
    expect(meses[2]).toEqual({ chave: '2026-03', discos: 1, escutas: 1 })
  })

  it('no Todos, um ano por barra, com os vazios entre eles', () => {
    expect(discosPorAno(escutas).map((b) => [b.chave, b.discos])).toEqual([
      ['2024', 1],
      ['2025', 0],
      ['2026', 2],
    ])
    expect(discosPorAno([])).toEqual([])
  })

  it('décadas pelos discos distintos, sem data por último', () => {
    expect(
      decadas([
        escuta('a', '2026-01-01', { ano: 1997 }),
        escuta('a', '2026-02-01', { ano: 1997 }),
        escuta('b', '2026-01-01', { ano: 1991 }),
        escuta('c', '2026-01-01', { ano: 1972 }),
        escuta('d', '2026-01-01', { ano: null }),
      ]),
    ).toEqual([
      { decada: 1970, discos: 1 },
      { decada: 1990, discos: 2 },
      { decada: null, discos: 1 },
    ])
  })

  it('tempo ouvido: duração vezes escutas, e conta o que falta', () => {
    const tempo = tempoOuvido(
      [
        escuta('a', '2026-01-01'),
        escuta('a', '2026-02-01'),
        escuta('b', '2026-01-01'),
        escuta('c', '2026-01-01'),
      ],
      new Map<string, Duracao>([
        ['a', 30 * 60000],
        ['b', null],
        ['d', 'erro'],
      ]),
    )
    expect(tempo).toEqual({
      ms: 60 * 60000,
      faltam: 1,
      semDuracao: 1,
      falharam: 0,
    })
  })

  it('o pedido que falhou fica à parte do que não tem duração', () => {
    const tempo = tempoOuvido(
      [escuta('a', '2026-01-01'), escuta('b', '2026-01-01')],
      new Map<string, Duracao>([
        ['a', 'erro'],
        ['b', null],
      ]),
    )
    expect(tempo).toEqual({ ms: 0, faltam: 0, semDuracao: 1, falharam: 1 })
  })

  it('formata o tempo em horas e minutos', () => {
    expect(formatarTempo(48 * 60000)).toBe('48 minutos')
    expect(formatarTempo(72 * 60000)).toBe('1 hora e 12 minutos')
    expect(formatarTempo(120 * 60000)).toBe('2 horas')
    expect(formatarTempo(37.4 * 3600000)).toBe('37 horas')
  })
})

describe('Retrospectiva (F3-2)', () => {
  const todas = [
    escuta('velho', '2025-06-01', { artistaId: 'rh' }),
    escuta('ok', '2026-02-10', { nota: 5, resenha: 'Curta.' }),
    escuta('kid', '2026-02-20', {
      nota: 5,
      resenha: 'Uma resenha bem mais longa.',
    }),
    escuta('homo', '2026-04-11', {
      nota: 4,
      artistaId: 'bj',
      artista: 'Björk',
    }),
    escuta('debut', '2026-04-12', {
      nota: 4.5,
      artistaId: 'bj',
      artista: 'Björk',
    }),
    escuta('dummy', '2026-09-01', {
      artistaId: 'po',
      artista: 'Portishead',
    }),
  ]
  const r = retrospectiva(todas, 2026)

  it('totais e artistas novos', () => {
    expect(r.discos).toBe(5)
    expect(r.escutas).toBe(5)
    expect(r.artistasNovos).toEqual(['bj', 'po'])
  })

  it('o disco mais bem avaliado desempata pela escuta mais recente', () => {
    expect(r.melhor?.albumId).toBe('kid')
  })

  it('o artista do ano tem mais discos; no empate, a maior média', () => {
    expect(r.artistaDoAno).toMatchObject({
      artistaId: 'rh',
      discos: 2,
      media: 5,
    })
  })

  it('o mês mais ativo, a primeira e a última escuta', () => {
    expect(r.mesMaisAtivo).toEqual({ mes: '2026-02', escutas: 2 })
    expect(r.primeira?.albumId).toBe('ok')
    expect(r.ultima?.albumId).toBe('dummy')
  })

  it('as resenhas mais longas primeiro', () => {
    expect(r.resenhas.map((e) => e.albumId)).toEqual(['kid', 'ok'])
  })

  it('um ano sem escutas fica vazio', () => {
    const vazio = retrospectiva(todas, 2020)
    expect(vazio).toMatchObject({
      discos: 0,
      melhor: null,
      artistaDoAno: null,
      mesMaisAtivo: null,
    })
  })
})

describe('ritmo semanal (decisão 0067)', () => {
  // 2026-12-26 é um sábado; a semana começa na segunda, dia 21.
  const HOJE = '2026-12-26'

  it('doze semanas, de segunda a domingo, com as vazias', () => {
    const { semanas } = ritmoSemanal(
      [
        escuta('a', '2026-12-21'),
        escuta('a', '2026-12-22'),
        escuta('b', '2026-12-20'),
        escuta('velho', '2026-10-04'),
      ],
      HOJE,
    )
    expect(semanas).toHaveLength(12)
    expect(semanas[0].chave).toBe('2026-10-05')
    expect(semanas.at(-1)).toEqual({
      chave: '2026-12-21',
      discos: 1,
      escutas: 2,
    })
    expect(semanas.at(-2)?.discos).toBe(1)
    expect(semanas.slice(0, 10).every((s) => s.discos === 0)).toBe(true)
  })

  it('a média conta desde a primeira escuta', () => {
    const recentes = [escuta('a', '2026-12-14'), escuta('b', '2026-12-21')]
    expect(ritmoSemanal(recentes, HOJE).media).toBe(1)
    expect(
      ritmoSemanal([...recentes, escuta('c', '2025-01-01')], HOJE).media,
    ).toBeCloseTo(2 / 12)
    expect(ritmoSemanal([], HOJE).media).toBe(0)
  })
})
