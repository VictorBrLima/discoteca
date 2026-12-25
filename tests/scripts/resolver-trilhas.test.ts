import { describe, expect, it } from 'vitest'
import curadas from '../../scripts/trilhas/nacionais.json'
import {
  escolherGrupo,
  resolverTrilha,
  type DiscoCurado,
  type TrilhaCurada,
} from '../../scripts/trilhas/resolver'
import { problemasDaTrilha } from '../../src/dominio/trilhas'

const DISCO: DiscoCurado = {
  artista: 'Cartola',
  titulo: 'Cartola',
  ano: 1976,
  subgenero: 'Samba',
  porque: 'Importa.',
}
const grupo = (id: string, data: string, tipos: string[] = []) => ({
  id,
  title: 'Cartola',
  'first-release-date': data,
  'secondary-types': tipos,
  'artist-credit': [{ name: 'Cartola', artist: { id: 'a1', name: 'Cartola' } }],
})

describe('escolherGrupo', () => {
  it('fica com o de ano próximo, e não com o homônimo do mesmo artista', () => {
    const achado = escolherGrupo(DISCO, [
      grupo('de-1974', '1974'),
      grupo('de-1976', '1976-10'),
    ])
    expect(achado?.id).toBe('de-1976')
  })

  it('coletânea nunca entra; ao vivo, só quando a lista pede', () => {
    expect(
      escolherGrupo(DISCO, [grupo('c', '1976', ['Compilation'])]),
    ).toBeUndefined()
    const aoVivo = [grupo('v', '1976', ['Live'])]
    expect(escolherGrupo(DISCO, aoVivo)).toBeUndefined()
    expect(escolherGrupo({ ...DISCO, aoVivo: true }, aoVivo)?.id).toBe('v')
  })
})

describe('resolverTrilha', () => {
  it('cita o artigo do disco, ou do artista, e relata o que ficou de fora', async () => {
    const curada: TrilhaCurada = {
      id: 'samba',
      nome: 'Samba',
      descricao: 'd',
      fontes: [{ nome: 'f', url: 'u' }],
      discos: [DISCO, { ...DISCO, titulo: 'Não existe' }],
    }
    const esperas: number[] = []
    const { trilha, fora } = await resolverTrilha(curada, {
      esperar: async (ms) => void esperas.push(ms),
      obter: async (url) => {
        const endereco = new URL(url)
        const corpo = endereco.searchParams.has('query')
          ? { 'release-groups': [grupo('rg1', '1976-10')] }
          : endereco.pathname.includes('/release-group/')
            ? { relations: [] }
            : endereco.pathname.includes('/artist/')
              ? {
                  relations: [
                    {
                      type: 'wikidata',
                      url: { resource: 'https://www.wikidata.org/wiki/Q1' },
                    },
                  ],
                }
              : { entities: { Q1: { sitelinks: { ptwiki: {} } } } }
        return new Response(JSON.stringify(corpo))
      },
    })
    expect(problemasDaTrilha(trilha)).toEqual([])
    expect(trilha.discos).toMatchObject([
      {
        albumId: 'rg1',
        artistaId: 'a1',
        decada: 1970,
        fonte: 'Artigo do artista na Wikipedia',
      },
    ])
    expect(fora).toEqual([
      'Cartola — Não existe (1976): não achei no MusicBrainz',
    ])
    // Um intervalo por pedido: 1 req/s.
    expect(esperas).toHaveLength(5)
  })
})

describe('lista das trilhas nacionais', () => {
  it.each(curadas.map((t) => [t.nome, t] as const))(
    '%s: de 15 a 25 discos, todos com os campos e sem repetir',
    (_, { discos }) => {
      expect(discos.length).toBeGreaterThanOrEqual(15)
      expect(discos.length).toBeLessThanOrEqual(25)
      for (const d of discos)
        expect(d.artista && d.titulo && d.subgenero && d.porque).toBeTruthy()
      const chaves = discos.map((d) => `${d.artista}|${d.titulo}|${d.ano}`)
      expect(new Set(chaves).size).toBe(discos.length)
    },
  )
})
