// Regras do índice de busca, puras: recebem o que veio do ListenBrainz, do
// MusicBrainz e do Wikidata e devolvem os itens do arquivo. As regras de disco original,
// ano e nome sem acentos são as de src/dominio, não uma cópia.

import type {
  AlbumDoIndice,
  ArtistaDoIndice,
  IndiceDeBusca,
} from '../../src/api/indice.ts'
import { anoDe } from '../../src/dominio/datas.ts'
import { normalizar } from '../../src/dominio/texto.ts'
import { tipoDeLancamento } from '../../src/dominio/tipos.ts'

/** Quantos itens de cada tipo o índice traz (fase-1.md, Busca). */
export const QUANTIDADE = 1000

/** Artista especial do MusicBrainz para discos de vários artistas. */
const VARIOS_ARTISTAS = '89ad4ac3-39f7-470e-963a-56509c546377'

/** Um item do ranking geral de álbuns do ListenBrainz. */
export interface AlbumDoRanking {
  release_group_mbid: string | null
  release_group_name: string
  artist_name: string
  artist_mbids?: string[]
  listen_count: number
}

/** Um item do ranking geral de artistas do ListenBrainz. */
export interface ArtistaDoRanking {
  artist_mbid: string | null
  artist_name: string
  listen_count: number
}

/** Um release group da busca do MusicBrainz (`release-group?query=rgid:…`). */
export interface GrupoMB {
  id: string
  title: string
  'primary-type'?: string | null
  'secondary-types'?: string[]
  'first-release-date'?: string
  'artist-credit'?: Array<{
    name: string
    joinphrase?: string
    artist: { id: string; name: string }
  }>
}

/** Até `limite` discos de estúdio, na ordem do ranking. */
export function montarAlbuns(
  ranking: readonly AlbumDoRanking[],
  grupos: readonly GrupoMB[],
  limite = QUANTIDADE,
): AlbumDoIndice[] {
  const porId = new Map(grupos.map((g) => [g.id, g]))
  const albuns: AlbumDoIndice[] = []
  const vistos = new Set<string>()
  for (const [i, item] of ranking.entries()) {
    if (albuns.length >= limite) break
    const id = item.release_group_mbid
    const grupo = id ? porId.get(id) : undefined
    if (!id || !grupo || vistos.has(id)) continue
    vistos.add(id)
    // Disco original: o mesmo tipo de lançamento da jornada (src/dominio).
    if (tipoDeLancamento(grupo) !== 'estudio') continue
    const credito = grupo['artist-credit'] ?? []
    albuns.push({
      mbid: id,
      nome: grupo.title,
      nomeSemAcentos: normalizar(grupo.title),
      artista: credito.map((c) => c.name + (c.joinphrase ?? '')).join(''),
      artistaMbid: credito[0]?.artist.id ?? '',
      ano: anoDe(grupo['first-release-date']),
      posicao: i + 1,
    })
  }
  return albuns
}

/** Até `limite` artistas do ranking de artistas. */
export function montarArtistas(
  ranking: readonly ArtistaDoRanking[],
  limite = QUANTIDADE,
): ArtistaDoIndice[] {
  const lista = new ArtistasUnicos(limite)
  for (const [i, item] of ranking.entries())
    if (item.artist_mbid)
      lista.incluir(item.artist_mbid, item.artist_name, i + 1)
  return lista.itens
}

/**
 * Alternativa para o ranking de artistas bloqueado: os artistas dos álbuns
 * do índice, cada um na posição do seu álbum mais bem colocado.
 */
export function artistasDosAlbuns(
  albuns: readonly AlbumDoIndice[],
  grupos: readonly GrupoMB[],
  limite = QUANTIDADE,
): ArtistaDoIndice[] {
  const porId = new Map(grupos.map((g) => [g.id, g]))
  const lista = new ArtistasUnicos(limite)
  // Os álbuns já vêm na ordem do ranking: o primeiro de cada artista é o
  // mais bem colocado.
  for (const album of albuns)
    for (const { artist } of porId.get(album.mbid)?.['artist-credit'] ?? [])
      if (artist.id !== VARIOS_ARTISTAS)
        lista.incluir(artist.id, artist.name, album.posicao)
  return lista.itens
}

/** Artistas sem repetição, na ordem em que chegam, até o limite. */
class ArtistasUnicos {
  readonly itens: ArtistaDoIndice[] = []
  private readonly vistos = new Set<string>()
  private readonly limite: number

  constructor(limite: number) {
    this.limite = limite
  }

  incluir(mbid: string, nome: string, posicao: number): void {
    if (this.vistos.has(mbid) || this.itens.length >= this.limite) return
    this.vistos.add(mbid)
    this.itens.push({ mbid, nome, nomeSemAcentos: normalizar(nome), posicao })
  }
}

/** Um artista da busca do MusicBrainz (`artist?query=arid:…`). */
export interface ArtistaMB {
  id: string
  name: string
  country?: string | null
  type?: string | null
  disambiguation?: string | null
}

/** A resposta do SPARQL do Wikidata: MBID (P434) e imagem (P18). */
export interface RespostaDasFotos {
  results?: {
    bindings: Array<{ mbid?: { value: string }; foto?: { value: string } }>
  }
}

/** O começo da URL que o Wikidata dá a cada imagem do Commons. */
const CAMINHO_DO_COMMONS = '/wiki/Special:FilePath/'

/** MBID → nome do arquivo da foto no Commons, sem codificação de URL. */
export function fotosDaResposta(
  resposta: RespostaDasFotos,
): Map<string, string> {
  const fotos = new Map<string, string>()
  for (const { mbid, foto } of resposta.results?.bindings ?? []) {
    const [, arquivo] = foto?.value.split(CAMINHO_DO_COMMONS) ?? []
    if (mbid && arquivo) fotos.set(mbid.value, decodeURIComponent(arquivo))
  }
  return fotos
}

/**
 * País, tipo e desambiguação do MusicBrainz e a foto do Wikidata, em cada
 * artista do índice. O que a fonte não tem fica de fora do item.
 */
export function completarArtistas(
  artistas: readonly ArtistaDoIndice[],
  artistasMB: readonly ArtistaMB[],
  fotos: ReadonlyMap<string, string>,
): ArtistaDoIndice[] {
  const porId = new Map(artistasMB.map((a) => [a.id, a]))
  return artistas.map((artista) => {
    const mb = porId.get(artista.mbid)
    const foto = fotos.get(artista.mbid)
    return {
      ...artista,
      ...(mb?.country && { pais: mb.country }),
      ...(mb?.type && { tipo: mb.type }),
      ...(mb?.disambiguation && { desambiguacao: mb.disambiguation }),
      ...(foto && { foto }),
    }
  })
}

/**
 * Os itens de um índice já publicado, com o nome sem acentos refeito pelo
 * `normalizar` atual. Os dados dos artistas ficam de fora: são consultados
 * de novo.
 */
export function renormalizar(indice: IndiceDeBusca): {
  artistas: ArtistaDoIndice[]
  albuns: AlbumDoIndice[]
} {
  return {
    artistas: indice.artistas.map(({ mbid, nome, posicao }) => ({
      mbid,
      nome,
      nomeSemAcentos: normalizar(nome),
      posicao,
    })),
    albuns: indice.albuns.map((album) => ({
      mbid: album.mbid,
      nome: album.nome,
      nomeSemAcentos: normalizar(album.nome),
      artista: album.artista,
      artistaMbid: album.artistaMbid,
      ano: album.ano,
      posicao: album.posicao,
    })),
  }
}
