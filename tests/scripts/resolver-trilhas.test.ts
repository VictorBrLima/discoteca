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

  it('aceita o tipo que a lista diz estar errado no MusicBrainz, e só ele', () => {
    const disco = { ...DISCO, tipoErrado: 'Audiobook' }
    expect(escolherGrupo(disco, [grupo('a', '1976', ['Audiobook'])])?.id).toBe(
      'a',
    )
    expect(escolherGrupo(disco, [grupo('r', '1976', ['Remix'])])).toBe(
      undefined,
    )
  })

  it('entre homônimos de anos vizinhos, fica com o do ano exato', () => {
    const achado = escolherGrupo(DISCO, [
      grupo('de-1975', '1975'),
      grupo('de-1976', '1976'),
    ])
    expect(achado?.id).toBe('de-1976')
  })

  it.each([
    ['Os Mutantes', ['Mutantes'], true],
    ['Tião Carreiro & Pardinho', ['Tião Carreiro e Pardinho'], true],
    ['Stan Getz & João Gilberto', ['Stan Getz', 'João Gilberto', 'Tom'], true],
    ['Leandro & Leonardo', ['Leonardo'], false],
  ])('%s com o crédito %j: %s', (artista, nomes, vale) => {
    const g = {
      ...grupo('g', '1976'),
      'artist-credit': nomes.map((name) => ({
        name,
        artist: { id: name, name },
      })),
    }
    expect(escolherGrupo({ ...DISCO, artista }, [g])?.id).toBe(
      vale ? 'g' : undefined,
    )
  })
})

describe('resolverTrilha', () => {
  const resolver = async (comArtigo: string[]) => {
    const curada: TrilhaCurada = {
      id: 'samba',
      nome: 'Samba',
      descricao: 'd',
      fontes: [{ nome: 'f', url: 'u' }],
      discos: [DISCO, { ...DISCO, titulo: 'Não existe' }],
    }
    const esperas: number[] = []
    const resultado = await resolverTrilha(curada, {
      esperar: async (ms) => void esperas.push(ms),
      obter: async (url) =>
        new Response(
          JSON.stringify(
            new URL(url).hostname === 'query.wikidata.org'
              ? {
                  results: {
                    bindings: comArtigo.map((value) => ({ id: { value } })),
                  },
                }
              : { 'release-groups': [grupo('rg1', '1976-10')] },
          ),
        ),
    })
    return { ...resultado, esperas }
  }
  const NAO_ACHADO = 'Cartola — Não existe (1976): não achei no MusicBrainz'

  it('resolve os discos numa busca só e relata o que ficou de fora', async () => {
    const { trilha, fora, esperas } = await resolver(['rg1', 'a1'])
    expect(problemasDaTrilha(trilha)).toEqual([])
    expect(trilha.discos).toMatchObject([
      {
        albumId: 'rg1',
        artistaId: 'a1',
        decada: 1970,
        fonte: 'Artigo do disco na Wikipedia',
      },
    ])
    expect(fora).toEqual([NAO_ACHADO])
    // Uma busca no MusicBrainz e uma no Wikidata, com o intervalo de cada uma.
    expect(esperas).toHaveLength(2)
  })

  it('sem artigo do disco, cita o do artista; sem nenhum, o disco sai', async () => {
    const doArtista = await resolver(['a1'])
    expect(doArtista.trilha.discos[0].fonte).toBe(
      'Artigo do artista na Wikipedia',
    )
    const semArtigo = await resolver([])
    expect(semArtigo.trilha.discos).toEqual([])
    expect(semArtigo.fora).toEqual([
      NAO_ACHADO,
      'Cartola — Cartola (1976): sem artigo na Wikipedia para citar',
    ])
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
