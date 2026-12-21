import { describe, expect, it } from 'vitest'
import type {
  Escuta,
  ItemDaBiblioteca,
  RetratoDeAlbum,
} from '../../src/dados/banco'
import {
  contarBiblioteca,
  discosDaBiblioteca,
  filtrarBiblioteca,
  ordenarBiblioteca,
  queroOuvir,
  type DiscoDaBiblioteca,
  type OrdemDaBiblioteca,
} from '../../src/dominio/biblioteca'
import { retratoDoDisco } from '../../src/dominio/registro'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'

const retrato = (
  titulo: string,
  { artista = 'Radiohead', data = '1997' as string | null } = {},
): RetratoDeAlbum =>
  retratoDoDisco({ id: titulo, titulo, data }, artista, artista)

const item = (
  titulo: string,
  dados: Partial<ItemDaBiblioteca> = {},
): ItemDaBiblioteca => ({
  albumId: titulo,
  retrato: retrato(titulo),
  criadoEm: '2026-01-01T10:00:00.000Z',
  alteradoEm: '2026-01-01T10:00:00.000Z',
  ...dados,
})

const escuta = (titulo: string, data: string, hora = '10'): Escuta => ({
  id: `${titulo}-${data}-${hora}`,
  albumId: titulo,
  data,
  retrato: retrato(titulo),
  criadoEm: `2026-12-20T${hora}:00:00.000Z`,
  alteradoEm: `2026-12-20T${hora}:00:00.000Z`,
})

const disco = (
  titulo: string,
  dados: Partial<DiscoDaBiblioteca> = {},
): DiscoDaBiblioteca => ({
  retrato: retrato(titulo),
  situacao: undefined,
  favorito: false,
  nota: undefined,
  ultimaEscuta: undefined,
  ...dados,
})

const titulos = (discos: readonly DiscoDaBiblioteca[]) =>
  discos.map((d) => d.retrato.titulo)

describe('discosDaBiblioteca (história 73)', () => {
  it('entra o disco com situação, ♥, Sua nota (até zero) ou escuta', () => {
    const discos = discosDaBiblioteca(
      [
        item('Situação', { situacao: 'abandonado' }),
        item('Coração', { favorito: true }),
        item('Nota zero', { nota: 0 }),
      ],
      [escuta('Só escuta', '2026-12-01')],
    )
    expect(titulos(discos).sort()).toEqual([
      'Coração',
      'Nota zero',
      'Situação',
      'Só escuta',
    ])
  })

  it('não entra o disco que só tem a edição preferida', () => {
    expect(
      discosDaBiblioteca([item('Kid A', { edicaoPreferida: 'x' })], []),
    ).toEqual([])
  })

  it('com escuta é Ouvido, uma vez só, com a escuta mais recente', () => {
    const [ouvido, ...resto] = discosDaBiblioteca(
      [item('Kid A', { situacao: 'quero-ouvir', nota: 4.5, favorito: true })],
      [
        escuta('Kid A', '2026-12-10', '11'),
        escuta('Kid A', '2026-12-10', '12'),
        escuta('Kid A', '2026-03-01', '13'),
      ],
    )
    expect(resto).toEqual([])
    expect(ouvido).toMatchObject({
      situacao: 'ouvido',
      nota: 4.5,
      favorito: true,
      ultimaEscuta: { id: 'Kid A-2026-12-10-12' },
    })
  })
})

const COLECAO = [
  disco('A', { situacao: 'ouvido', favorito: true }),
  disco('B', { situacao: 'ouvido' }),
  disco('C', { situacao: 'quero-ouvir', favorito: true }),
  disco('D', { situacao: 'abandonado' }),
  disco('E', { favorito: true }),
]

describe('filtrarBiblioteca (história 74)', () => {
  const filtrados = (
    situacao: DiscoDaBiblioteca['situacao'],
    soFavoritos: boolean,
  ) => titulos(filtrarBiblioteca(COLECAO, { situacao, soFavoritos }))

  it('sem filtro, mostra todos, inclusive os abandonados', () => {
    expect(filtrados(undefined, false)).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('a situação e o ♥ combinam', () => {
    expect(filtrados('ouvido', false)).toEqual(['A', 'B'])
    expect(filtrados(undefined, true)).toEqual(['A', 'C', 'E'])
    expect(filtrados('ouvido', true)).toEqual(['A'])
    expect(filtrados('ouvindo', true)).toEqual([])
  })
})

describe('contarBiblioteca (história 74)', () => {
  it('sem filtro, conta tudo; uma situação sem disco vale zero', () => {
    expect(
      contarBiblioteca(COLECAO, { situacao: undefined, soFavoritos: false }),
    ).toEqual({
      todas: 5,
      porSituacao: {
        'quero-ouvir': 1,
        ouvindo: 0,
        ouvido: 2,
        abandonado: 1,
      },
      favoritos: 3,
    })
  })

  it('cada número é o que o filtro mostraria com o outro como está', () => {
    // Com o ♥ ligado, as situações contam só os favoritos; com Ouvido ligado,
    // o ♥ conta só os ouvidos. Trocar de situação não depende da atual.
    expect(
      contarBiblioteca(COLECAO, { situacao: 'ouvido', soFavoritos: true }),
    ).toEqual({
      todas: 3,
      porSituacao: {
        'quero-ouvir': 1,
        ouvindo: 0,
        ouvido: 1,
        abandonado: 0,
      },
      favoritos: 1,
    })
  })
})

describe('ordenarBiblioteca (história 75)', () => {
  const ordenados = (
    ordem: OrdemDaBiblioteca,
    discos: readonly DiscoDaBiblioteca[],
  ) => titulos(ordenarBiblioteca(discos, ordem))

  it('por última escuta: a mais nova primeiro, sem escuta no fim', () => {
    expect(
      ordenados('escuta', [
        disco('sem escuta'),
        disco('antiga', { ultimaEscuta: escuta('x', '2025-05-01', '18') }),
        disco('hoje cedo', { ultimaEscuta: escuta('x', '2026-12-20', '08') }),
        disco('hoje tarde', { ultimaEscuta: escuta('x', '2026-12-20', '15') }),
      ]),
    ).toEqual(['hoje tarde', 'hoje cedo', 'antiga', 'sem escuta'])
  })

  it('por nota: da maior à menor, com zero antes de sem nota', () => {
    expect(
      ordenados('nota', [
        disco('sem nota'),
        disco('zero', { nota: 0 }),
        disco('cinco', { nota: 5 }),
        disco('três e meio', { nota: 3.5 }),
      ]),
    ).toEqual(['cinco', 'três e meio', 'zero', 'sem nota'])
  })

  it('por artista: alfabética sem acentos, e os discos dele por lançamento', () => {
    const de = (artista: string, titulo: string, data: string) =>
      disco(titulo, { retrato: retrato(titulo, { artista, data }) })
    expect(
      ordenados('artista', [
        de('Radiohead', 'Kid A', '2000-10-02'),
        de('Édith Piaf', 'Bobino', '1956'),
        de('Elis Regina', 'Elis', '1972'),
        de('Radiohead', 'The Bends', '1995-03-13'),
        de('blur', 'Parklife', '1994-04-25'),
      ]),
    ).toEqual(['Parklife', 'Bobino', 'Elis', 'The Bends', 'Kid A'])
  })

  it('por ano, na discografia gravada: do primeiro ao último, sem data no fim', () => {
    const daRadiohead = [
      'In Rainbows',
      'Pablo Honey',
      'Amnesiac',
      'OK Computer',
      'Kid A',
    ].map((titulo) => {
      const grupo = gruposDaRadiohead.find((g) => g.title === titulo)!
      return disco(titulo, {
        retrato: retrato(titulo, { data: grupo['first-release-date'] }),
      })
    })
    const semData = disco('Sem data', {
      retrato: retrato('Sem data', { data: null }),
    })
    expect(ordenados('ano', [semData, ...daRadiohead])).toEqual([
      'Pablo Honey',
      'OK Computer',
      'Kid A',
      'Amnesiac',
      'In Rainbows',
      'Sem data',
    ])
  })

  it('no empate, vale o lançamento e depois o título, em toda ordem', () => {
    const discos = ['c 2001', 'b 1999', 'a 2001'].map((titulo) =>
      disco(titulo, {
        nota: 4,
        retrato: retrato(titulo, { data: titulo.slice(2) }),
      }),
    )
    for (const ordem of ['escuta', 'nota', 'artista', 'ano'] as const)
      expect(ordenados(ordem, discos)).toEqual(['b 1999', 'a 2001', 'c 2001'])
  })

  it('um registro antigo, só com o ano, entra pela data que tem', () => {
    const { data: _, ...soAno } = retrato('Antigo', { data: '1998' })
    expect(
      ordenados('ano', [
        disco('Depois', { retrato: retrato('Depois', { data: '1998-06' }) }),
        disco('Antigo', { retrato: soAno }),
      ]),
    ).toEqual(['Antigo', 'Depois'])
  })

  it('não muda a lista recebida', () => {
    const discos = [disco('b', { nota: 1 }), disco('a', { nota: 5 })]
    ordenarBiblioteca(discos, 'nota')
    expect(titulos(discos)).toEqual(['b', 'a'])
  })
})

describe('queroOuvir (história 79)', () => {
  const em = (dia: string) => `2026-12-${dia}T10:00:00.000Z`

  it('discos e artistas juntos, os mexidos por último primeiro', () => {
    const fileira = queroOuvir(
      [
        item('Kid A', { situacao: 'quero-ouvir', alteradoEm: em('10') }),
        item('Amnesiac', { situacao: 'quero-ouvir', alteradoEm: em('14') }),
      ],
      [],
      [{ artistaId: 'bj', retrato: 'Björk', criadoEm: em('12') }],
    )
    expect(fileira).toEqual([
      { tipo: 'disco', retrato: retrato('Amnesiac') },
      { tipo: 'artista', artistaId: 'bj', nome: 'Björk' },
      { tipo: 'disco', retrato: retrato('Kid A') },
    ])
  })

  it('fora os já ouvidos e os de outra situação', () => {
    expect(
      queroOuvir(
        [
          item('Ouvido', { situacao: 'quero-ouvir' }),
          item('Ouvindo', { situacao: 'ouvindo' }),
          item('Só coração', { favorito: true }),
        ],
        [escuta('Ouvido', '2026-12-01')],
        [],
      ),
    ).toEqual([])
  })
})
