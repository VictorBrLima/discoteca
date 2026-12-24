import { describe, expect, it } from 'vitest'
import type { Escuta } from '../../src/dados/banco'
import { TRILHAS } from '../../src/dados/trilhas/catalogo'
import {
  artistasDasNovidades,
  saiaDaCaixa,
  somarDias,
  textoDaAtualizacao,
} from '../../src/dominio/novidades'

const escuta = (artistaId: string, data: string) =>
  ({
    albumId: `a-${artistaId}`,
    data,
    criadaEm: `${data}T12:00:00.000Z`,
    retrato: { artistaId },
  }) as unknown as Escuta

describe('somarDias', () => {
  it('soma e volta dias, atravessando o mês e o ano', () => {
    expect(somarDias('2026-12-23', 10)).toBe('2027-01-02')
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
    expect(somarDias('2026-12-23', 0)).toBe('2026-12-23')
  })
})

describe('artistasDasNovidades', () => {
  it('os seguidos vêm primeiro, o seguido por último antes, sem repetir', () => {
    const artistas = artistasDasNovidades(
      [
        { artistaId: 's1', seguidoEm: '2026-12-01T10:00:00Z' },
        { artistaId: 's2', seguidoEm: '2026-12-20T10:00:00Z' },
      ],
      [escuta('e1', '2026-12-10'), escuta('s1', '2026-12-11')],
      [{ artistaId: 'j1' }],
    )
    expect(artistas.slice(0, 2)).toEqual(['s2', 's1'])
    expect(new Set(artistas).size).toBe(artistas.length)
    expect(artistas).toEqual(expect.arrayContaining(['e1', 'j1']))
  })

  it('sem nada, não há artistas', () => {
    expect(artistasDasNovidades([], [], [])).toEqual([])
  })
})

describe('saiaDaCaixa', () => {
  it('seis discos não ouvidos, das duas trilhas e de décadas diferentes', () => {
    const discos = saiaDaCaixa(TRILHAS, new Set())
    expect(discos).toHaveLength(6)
    expect(new Set(discos.map((d) => d.trilha.id)).size).toBe(2)
    const decadasDaPrimeira = discos
      .filter((d) => d.trilha.id === discos[0].trilha.id)
      .map((d) => d.disco.decada)
    expect(new Set(decadasDaPrimeira).size).toBe(decadasDaPrimeira.length)
  })

  it('pula os ouvidos e começa pela trilha menos ouvida', () => {
    const [mais, menos] = TRILHAS
    const ouvidos = new Set(mais.discos.slice(0, 3).map((d) => d.albumId))
    const discos = saiaDaCaixa(TRILHAS, ouvidos)
    expect(discos[0].trilha.id).toBe(menos.id)
    expect(discos.some((d) => ouvidos.has(d.disco.albumId))).toBe(false)
  })

  it('com tudo ouvido, fica vazio', () => {
    const todos = new Set(
      TRILHAS.flatMap((t) => t.discos.map((d) => d.albumId)),
    )
    expect(saiaDaCaixa(TRILHAS, todos)).toEqual([])
  })
})

describe('textoDaAtualizacao', () => {
  it('diz o dia e o mês', () => {
    expect(textoDaAtualizacao('2026-12-23T12:00:00Z')).toBe(
      'Atualizado em 23 de dezembro',
    )
  })
})
