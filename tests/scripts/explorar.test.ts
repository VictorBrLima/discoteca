import { describe, expect, it, vi } from 'vitest'
import { coletar, pesoDoDisco } from '../../scripts/explorar/coletar'
import {
  generosDoGrupo,
  MINIMO_NO_GENERO,
  montarPaginas,
  POR_ARTISTA,
  POR_DIA,
  POR_GENERO,
  type GrupoComEtiquetas,
} from '../../scripts/explorar/montar'

const grupo = (
  id: string,
  outros: Partial<GrupoComEtiquetas> = {},
): GrupoComEtiquetas =>
  ({
    id,
    title: id,
    'primary-type': 'Album',
    'first-release-date': '1970-05-01',
    'artist-credit': [{ name: 'Alguém', artist: { id: 'a', name: 'Alguém' } }],
    tags: [{ name: 'rock', count: 5 }],
    ...outros,
  }) as GrupoComEtiquetas

const muitos = (quantos: number, outros?: Partial<GrupoComEtiquetas>) =>
  Array.from({ length: quantos }, (_, i) =>
    grupo(`d${String(i).padStart(3, '0')}`, {
      'artist-credit': [
        { name: `Artista ${i}`, artist: { id: `a${i}`, name: `Artista ${i}` } },
      ],
      ...outros,
    }),
  )
const CONHECIDOS = new Set(['rock', 'jazz', 'r&b'])
const montar = (
  grupos: GrupoComEtiquetas[],
  pesos: Array<[string, number]> = [],
) => montarPaginas(grupos, new Map(pesos), CONHECIDOS, '2026-12-26')

describe('montar as páginas do Explorar (decisão 0067)', () => {
  it('os gêneros: só os conhecidos e com parte dos votos', () => {
    const tags = [
      { name: 'jazz', count: 2 },
      { name: 'rock', count: 8 },
      { name: 'r&b', count: 1 },
      { name: 'favorito do fulano', count: 9 },
    ]
    expect(generosDoGrupo(grupo('x', { tags }), CONHECIDOS)).toEqual([
      'rock',
      'jazz',
    ])
  })

  it('só álbuns de estúdio com data entram', () => {
    const { arquivos } = montar([
      ...muitos(MINIMO_NO_GENERO),
      grupo('ao vivo', { 'secondary-types': ['Live'] }),
      grupo('ep', { 'primary-type': 'EP' }),
      grupo('sem data', { 'first-release-date': '' }),
    ])
    expect(arquivos.get('genero-rock')).toHaveLength(MINIMO_NO_GENERO)
  })

  it('escolhe os mais conhecidos e os deixa na ordem de lançamento', () => {
    const grupos = [
      ...muitos(POR_GENERO),
      grupo('mais conhecido', { 'first-release-date': '1965' }),
    ]
    const { arquivos, indice } = montar(grupos, [['mais conhecido', 900]])
    const pagina = arquivos.get('genero-rock')!
    expect(pagina).toHaveLength(POR_GENERO)
    expect(pagina[0].id).toBe('mais conhecido')
    expect(pagina.map((d) => d.id)).not.toContain('d059')
    expect(pagina[0]).not.toHaveProperty('peso')
    expect(indice.generos).toEqual([
      { id: 'rock', nome: 'rock', discos: POR_GENERO },
    ])
    expect(indice.decadas).toEqual([1970])
  })

  it('um disco só do gênero passa à frente de um que tem outros', () => {
    const { arquivos } = montar(
      [
        ...muitos(POR_GENERO),
        grupo('misturado', {
          tags: [
            { name: 'rock', count: 1 },
            { name: 'jazz', count: 1 },
            { name: 'r&b', count: 1 },
          ],
        }),
      ],
      [
        ...muitos(POR_GENERO).map((d): [string, number] => [d.id, 10]),
        ['misturado', 20],
      ],
    )
    const ids = arquivos.get('genero-rock')!.map((d) => d.id)
    expect(ids).toHaveLength(POR_GENERO)
    expect(ids).not.toContain('misturado')
  })

  it('no máximo três discos do mesmo artista', () => {
    const { arquivos } = montar([
      ...muitos(MINIMO_NO_GENERO),
      ...[1, 2, 3, 4, 5].map((n) => grupo(`do mesmo ${n}`)),
    ])
    expect(arquivos.get('genero-rock')).toHaveLength(
      MINIMO_NO_GENERO + POR_ARTISTA,
    )
  })

  it('gênero com poucos discos não ganha página nem aparece nos discos', () => {
    const grupos = muitos(MINIMO_NO_GENERO)
    grupos[0].tags = [
      { name: 'rock', count: 5 },
      { name: 'jazz', count: 5 },
    ]
    const { arquivos } = montar(grupos)
    expect(arquivos.has('genero-jazz')).toBe(false)
    expect(arquivos.get('genero-rock')![0].generos).toEqual(['rock'])
  })

  it('neste dia: os mais conhecidos de cada dia, sem 1º de janeiro', () => {
    const { arquivos } = montar([
      ...muitos(POR_DIA + 3, { 'first-release-date': '1980-01-15' }),
      grupo('réveillon', { 'first-release-date': '1980-01-01' }),
    ])
    expect(arquivos.get('dia-01')).toHaveLength(POR_DIA)
    expect(arquivos.get('dia-02')).toEqual([])
  })
})

describe('coletar', () => {
  it('o ranking vale mais para quem está no topo', () => {
    expect(pesoDoDisco(3)).toBe(3)
    expect(pesoDoDisco(3, 1)).toBe(53)
    expect(pesoDoDisco(3, 501)).toBe(28)
  })

  it('pede os muito editados e completa só as páginas curtas', async () => {
    const buscas: string[] = []
    const obter = vi.fn(async (url: string) => {
      const { pathname, searchParams } = new URL(url)
      if (pathname.endsWith('/genre/all'))
        return Response.json({ 'genre-count': 1, genres: [{ name: 'rock' }] })
      if (pathname.includes('/stats/sitewide/'))
        return Response.json({
          payload: {
            release_groups:
              searchParams.get('offset') === '0'
                ? [{ release_group_mbid: 'do ranking' }, {}]
                : [],
          },
        })
      const query = searchParams.get('query')!
      const offset = Number(searchParams.get('offset'))
      buscas.push(query)
      if (query.includes('tag:"choro"'))
        return new Response('', { status: 404 })
      if (query.startsWith('(rgid:'))
        return Response.json({
          count: 1,
          'release-groups': [grupo('do ranking', { count: 4 })],
        })
      if (
        query.startsWith(
          'firstreleasedate:[1970 TO 1970-12-31] AND releases:[15',
        )
      )
        return Response.json({
          count: 150,
          'release-groups': muitos(150, { count: 30 }).slice(
            offset,
            offset + 100,
          ),
        })
      return Response.json({ count: 0, 'release-groups': [] })
    })
    const avisar = vi.fn()
    const coleta = await coletar({ obter, esperar: async () => {}, avisar })

    expect(coleta.grupos).toHaveLength(151)
    expect(coleta.pesos.get('do ranking')).toBe(54)
    expect(coleta.pesos.get('d000')).toBe(30)
    const faixasDe = (comeco: string) =>
      buscas
        .filter((q) => q.startsWith(comeco))
        .map((q) => /releases:(\[.+?\])/.exec(q)?.[1])
    // As duas páginas dos muito editados já enchem os anos 70 e o rock.
    expect(faixasDe('firstreleasedate:[1970 TO 1970')).toEqual([
      '[15 TO *]',
      '[15 TO *]',
    ])
    expect(faixasDe('firstreleasedate:[1970 TO 1979')).toEqual([])
    expect(faixasDe('tag:"rock"')).toEqual([])
    expect(faixasDe('tag:"samba"')).toEqual([
      '[8 TO 14]',
      '[4 TO 7]',
      '[2 TO 3]',
    ])
    // A falha é contada, para o script não gravar uma coleta pela metade.
    expect(coleta.falhas).toBe(3)
    expect(avisar).toHaveBeenCalledWith(expect.stringContaining('choro'))
  })
})
