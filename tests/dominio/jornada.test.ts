import { describe, expect, it } from 'vitest'
import discografia from '../fixtures/musicbrainz/discografia-radiohead.json'
import {
  jornada,
  linhaDoTempo,
  situacaoDoAlbum,
  type DiscoDaDiscografia,
  estadosComDisco,
} from '../../src/dominio/jornada'
import { tipoDeLancamento } from '../../src/dominio/tipos'

const HOJE = '2026-12-08'

const disco = (
  id: string,
  data: string | undefined,
  tipo: DiscoDaDiscografia['tipo'] = 'estudio',
): DiscoDaDiscografia => ({ id, titulo: id, data, tipo })

const nada = new Set<string>()

describe('situacaoDoAlbum (0009, 0013)', () => {
  it('com escuta é Ouvido e vence a situação guardada, inclusive Abandonado', () => {
    expect(situacaoDoAlbum(undefined, true)).toBe('ouvido')
    expect(situacaoDoAlbum('quero-ouvir', true)).toBe('ouvido')
    expect(situacaoDoAlbum('ouvindo', true)).toBe('ouvido')
    expect(situacaoDoAlbum('abandonado', true)).toBe('ouvido')
  })

  it('sem escuta, volta a situação guardada', () => {
    expect(situacaoDoAlbum('quero-ouvir', false)).toBe('quero-ouvir')
    expect(situacaoDoAlbum('ouvindo', false)).toBe('ouvindo')
    expect(situacaoDoAlbum('abandonado', false)).toBe('abandonado')
    expect(situacaoDoAlbum(undefined, false)).toBeNull()
  })
})

describe('jornada: discos do modo', () => {
  const discos = [
    disco('ao-vivo', '1995', 'ao-vivo'),
    disco('estudio-2', '1997'),
    disco('ep', '1996', 'ep'),
    disco('single', '1994', 'single'),
    disco('estudio-1', '1993'),
    disco('coletanea', '1998', 'coletanea'),
  ]

  it('ficam só os tipos do modo, em ordem de lançamento (história 26)', () => {
    const ids = (modo: 'essencial' | 'completo' | 'arqueologo') =>
      jornada({
        discos,
        modo,
        hoje: HOJE,
        comEscuta: nada,
        abandonados: nada,
      }).contados.map((d) => d.id)

    expect(ids('essencial')).toEqual(['estudio-1', 'estudio-2'])
    expect(ids('completo')).toEqual(['estudio-1', 'single', 'ep', 'estudio-2'])
    expect(ids('arqueologo')).toEqual([
      'estudio-1',
      'single',
      'ao-vivo',
      'ep',
      'estudio-2',
    ])
  })

  it('discos ainda não lançados ficam fora; sem data, no fim e dentro', () => {
    const resultado = jornada({
      discos: [
        disco('futuro', '2027-03-01'),
        disco('sem-data', undefined),
        disco('lancado', '2020'),
      ],
      modo: 'essencial',
      hoje: HOJE,
      comEscuta: nada,
      abandonados: nada,
    })
    expect(resultado.contados.map((d) => d.id)).toEqual(['lancado', 'sem-data'])
    expect(resultado.total).toBe(2)
  })
})

describe('jornada: progresso (história 28)', () => {
  it('discos do modo com escuta ÷ total do modo', () => {
    const resultado = jornada({
      discos: [
        disco('a', '1990'),
        disco('b', '1991'),
        disco('c', '1992'),
        disco('ep', '1993', 'ep'),
      ],
      modo: 'essencial',
      hoje: HOJE,
      comEscuta: new Set(['a', 'c', 'ep']),
      abandonados: nada,
    })
    // O EP ouvido não conta no Essencial.
    expect(resultado).toMatchObject({ ouvidos: 2, total: 3 })
  })

  it('abandonados continuam no total', () => {
    const resultado = jornada({
      discos: [disco('a', '1990'), disco('b', '1991')],
      modo: 'essencial',
      hoje: HOJE,
      comEscuta: nada,
      abandonados: new Set(['a']),
    })
    expect(resultado).toMatchObject({ ouvidos: 0, total: 2 })
  })
})

describe('jornada: próximo disco (história 29)', () => {
  const base = {
    modo: 'essencial' as const,
    hoje: HOJE,
    comEscuta: nada,
    abandonados: nada,
  }

  it('é o mais antigo do modo sem escuta', () => {
    const { proximo } = jornada({
      ...base,
      discos: [disco('c', '1992'), disco('a', '1990'), disco('b', '1991')],
      comEscuta: new Set(['a']),
    })
    expect(proximo?.id).toBe('b')
  })

  it('pula os que estão na situação Abandonado', () => {
    const { proximo } = jornada({
      ...base,
      discos: [disco('a', '1990'), disco('b', '1991'), disco('c', '1992')],
      comEscuta: new Set(['a']),
      abandonados: new Set(['b']),
    })
    expect(proximo?.id).toBe('c')
  })

  it('o seguinte é o que vira o próximo quando este for ouvido', () => {
    const entrada = {
      ...base,
      discos: [
        disco('a', '1990'),
        disco('b', '1991'),
        disco('c', '1992'),
        disco('d', '1993'),
      ],
      comEscuta: new Set(['b']),
      abandonados: new Set(['c']),
    }
    const { proximo, seguinte } = jornada(entrada)
    expect([proximo?.id, seguinte?.id]).toEqual(['a', 'd'])

    const depois = jornada({ ...entrada, comEscuta: new Set(['a', 'b']) })
    expect(depois.proximo?.id).toBe('d')
    expect(depois.seguinte).toBeNull()
  })

  it('nunca é um disco ainda não lançado', () => {
    const { proximo } = jornada({
      ...base,
      discos: [disco('a', '1990'), disco('futuro', '2027')],
      comEscuta: new Set(['a']),
    })
    expect(proximo).toBeNull()
  })

  it('pode ser um disco sem data, depois de todos os datados', () => {
    const { proximo } = jornada({
      ...base,
      discos: [disco('sem-data', undefined), disco('a', '1990')],
      comEscuta: new Set(['a']),
    })
    expect(proximo?.id).toBe('sem-data')
  })

  it('com tudo ouvido ou abandonado, não há próximo', () => {
    const { proximo } = jornada({
      ...base,
      discos: [disco('a', '1990'), disco('b', '1991')],
      comEscuta: new Set(['a']),
      abandonados: new Set(['b']),
    })
    expect(proximo).toBeNull()
  })
})

describe('jornada: Radiohead no modo Essencial', () => {
  const discos = discografia['release-groups'].map((g) => ({
    id: g.title,
    titulo: g.title,
    data: g['first-release-date'],
    tipo: tipoDeLancamento(g),
  }))

  it('ouvidos Pablo Honey e The Bends, abandonado OK Computer: próximo é Kid A', () => {
    const resultado = jornada({
      discos,
      modo: 'essencial',
      hoje: HOJE,
      comEscuta: new Set(['Pablo Honey', 'The Bends']),
      abandonados: new Set(['OK Computer']),
    })
    expect(resultado.proximo?.titulo).toBe('Kid A')
    expect(resultado).toMatchObject({ ouvidos: 2, total: 9 })
  })
})

describe('linhaDoTempo', () => {
  const linha = (
    discos: DiscoDaDiscografia[],
    comEscuta = nada,
    abandonados = nada,
  ) =>
    linhaDoTempo({
      discos,
      modo: 'essencial',
      hoje: HOJE,
      comEscuta,
      abandonados,
    })

  it('dá o estado de cada disco, e o não lançado aparece sem ser a vez', () => {
    const itens = linha(
      [
        disco('futuro', '2027-03'),
        disco('ouvido', '1990'),
        disco('abandonado', '1991'),
        disco('da-vez', '1992'),
        disco('depois', '1993'),
        disco('ep', '1994', 'ep'),
      ],
      new Set(['ouvido']),
      new Set(['abandonado']),
    )
    expect(itens.map((i) => [i.disco.id, i.estado])).toEqual([
      ['ouvido', 'ouvido'],
      ['abandonado', 'abandonado'],
      ['da-vez', 'atual'],
      ['depois', 'falta'],
      ['futuro', 'nao-lancado'],
    ])
  })

  it('conta os anos até o próximo só quando pulam um ano ou mais', () => {
    const itens = linha([
      disco('a', '1997-06-16'),
      disco('b', '2000'),
      disco('c', '2001'),
      disco('d', '2001-12'),
      disco('sem-data', undefined),
    ])
    expect(itens.map((i) => [i.ano, i.anosAteOProximo])).toEqual([
      [1997, 3],
      [2000, null],
      [2001, null],
      [2001, null],
      [null, null],
    ])
  })

  it('nos discos de estúdio da Radiohead gravados, cinco anos até o último', () => {
    const itens = linha(
      discografia['release-groups'].map((g) => ({
        id: g.id,
        titulo: g.title,
        data: g['first-release-date'],
        tipo: tipoDeLancamento(g),
      })),
    )
    expect(itens.at(-1)?.disco.titulo).toBe('A Moon Shaped Pool')
    expect(itens.at(-2)?.anosAteOProximo).toBe(5)
  })
})

describe('estadosComDisco', () => {
  const discos = ['a', 'b', 'c', 'd'].map((id, i) => ({
    id,
    titulo: id,
    data: String(1990 + i),
    tipo: 'estudio' as const,
  }))
  const andamento = jornada({
    discos,
    modo: 'essencial',
    hoje: '2026-12-20',
    comEscuta: new Set(['a']),
    abandonados: new Set(),
  })

  it('acende o disco da página, e não o da vez', () => {
    expect(andamento.estados).toEqual(['ouvido', 'atual', 'falta', 'falta'])
    expect(estadosComDisco(andamento, 'c')).toEqual([
      'ouvido',
      'falta',
      'atual',
      'falta',
    ])
    expect(estadosComDisco(andamento, 'a')).toEqual([
      'atual',
      'falta',
      'falta',
      'falta',
    ])
  })

  it('um disco fora do modo mantém o da vez', () => {
    expect(estadosComDisco(andamento, 'outro')).toEqual(andamento.estados)
  })
})
