import { describe, expect, it } from 'vitest'
import {
  contarPorTipo,
  discosDaDiscografia,
  filtrarPorTipos,
  TIPOS_PADRAO,
  type GrupoDaDiscografia,
} from '../../src/dominio/discografia'
import discografiaGravada from '../fixtures/musicbrainz/discografia-radiohead.json'

const radiohead = discografiaGravada['release-groups'] as GrupoDaDiscografia[]

function grupo(
  id: string,
  title: string,
  data: string,
  primario = 'Album',
  secundarios: string[] = [],
): GrupoDaDiscografia {
  return {
    id,
    title,
    'first-release-date': data,
    'primary-type': primario,
    'secondary-types': secundarios,
  }
}

describe('discosDaDiscografia', () => {
  it('ordena pela data de lançamento original, com as datas parciais completadas', () => {
    const discos = discosDaDiscografia([
      grupo('c', 'Kid A', '2000-10-02'),
      grupo('a', 'Pablo Honey', '1993'),
      grupo('b', 'The Bends', '1995-03'),
    ])

    expect(discos.map((d) => d.titulo)).toEqual([
      'Pablo Honey',
      'The Bends',
      'Kid A',
    ])
  })

  it('discos sem data ficam no fim; empate de data vai pelo título', () => {
    const discos = discosDaDiscografia([
      grupo('x', 'Sem data', ''),
      grupo('b', 'Bravo', '2001'),
      grupo('a', 'alfa', '2001'),
    ])

    expect(discos.map((d) => d.titulo)).toEqual(['alfa', 'Bravo', 'Sem data'])
    expect(discos[2]).toMatchObject({ data: null, ano: null })
  })

  it('cada disco leva o tipo, o ano e a desambiguação', () => {
    const [disco] = discosDaDiscografia([
      {
        ...grupo('v', 'I Might Be Wrong', '2001-11-12', 'Album', ['Live']),
        disambiguation: 'live recordings',
      },
    ])

    expect(disco).toEqual({
      id: 'v',
      titulo: 'I Might Be Wrong',
      data: '2001-11-12',
      ano: 2001,
      tipo: 'ao-vivo',
      desambiguacao: 'live recordings',
    })
  })

  it('um release group repetido entra uma vez', () => {
    const discos = discosDaDiscografia([
      grupo('a', 'OK Computer', '1997-05-21'),
      grupo('a', 'OK Computer', '1997-05-21'),
    ])

    expect(discos).toHaveLength(1)
  })

  it('na Radiohead gravada, os originais são os 9 álbuns de estúdio, em ordem', () => {
    const originais = filtrarPorTipos(
      discosDaDiscografia(radiohead),
      TIPOS_PADRAO,
    )

    expect(originais.map((d) => `${d.ano} ${d.titulo}`)).toEqual([
      '1993 Pablo Honey',
      '1994 The Bends',
      '1997 OK Computer',
      '2000 Kid A',
      '2001 Amnesiac',
      '2003 Hail to the Thief',
      '2007 In Rainbows',
      '2011 The King of Limbs',
      '2016 A Moon Shaped Pool',
    ])
  })
})

describe('contarPorTipo', () => {
  it('conta os discos de cada tipo e deixa de fora os tipos sem disco', () => {
    const discos = discosDaDiscografia([
      grupo('1', 'A', '2000'),
      grupo('2', 'B', '2001'),
      grupo('3', 'C', '2002', 'EP'),
      grupo('4', 'D', '2003', 'Album', ['Live']),
    ])

    expect(contarPorTipo(discos)).toEqual(
      new Map([
        ['estudio', 2],
        ['ep', 1],
        ['ao-vivo', 1],
      ]),
    )
  })

  it('na Radiohead gravada, as coletâneas com outro tipo secundário contam pelo tipo que vence', () => {
    const contagem = contarPorTipo(discosDaDiscografia(radiohead))

    // Primeira página de 100 (de 589), gravada em 16 dez 2026.
    expect(contagem.get('estudio')).toBe(9)
    expect(contagem.get('ep')).toBe(8)
    expect(contagem.get('single')).toBe(39)
    // Live vence o tipo primário: 2 singles ao vivo e 4 EPs ao vivo contam aqui.
    expect(contagem.get('ao-vivo')).toBe(19)
    // Compilation vence Demo, Remix e o tipo EP (3 discos).
    expect(contagem.get('coletanea')).toBe(8)
    expect(contagem.get('remix')).toBe(14)
    // Interview, Broadcast sem tipo secundário e o grupo sem tipo.
    expect(contagem.get('outros')).toBe(3)
  })
})

describe('filtrarPorTipos', () => {
  const discos = () =>
    discosDaDiscografia([
      grupo('1', 'Estúdio 1', '2000'),
      grupo('2', 'Um EP', '2001', 'EP'),
      grupo('3', 'Estúdio 2', '2002'),
      grupo('4', 'Ao vivo', '2003', 'Album', ['Live']),
    ])

  it('o padrão é só os álbuns de estúdio (história 22)', () => {
    expect(filtrarPorTipos(discos(), TIPOS_PADRAO).map((d) => d.id)).toEqual([
      '1',
      '3',
    ])
  })

  it('os tipos marcados se somam, sem mudar a ordem (história 23)', () => {
    expect(
      filtrarPorTipos(discos(), new Set(['estudio', 'ep'])).map((d) => d.id),
    ).toEqual(['1', '2', '3'])
  })

  it('sem nenhum tipo marcado, a lista fica vazia', () => {
    expect(filtrarPorTipos(discos(), new Set())).toEqual([])
  })
})
