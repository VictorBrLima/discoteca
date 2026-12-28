// As linhas de resultado da busca, montadas a partir do índice, dos itens do
// usuário ou do MusicBrainz, já com os textos em português.

import type { LadoDaCapa } from '../../api/capas'
import type { AlbumDaBuscaMB, ArtistaDaBuscaMB } from '../../api/musicbrainz'
import type { NomeDoCatalogo } from '../../api/catalogo'
import { anoDe } from '../../dominio/datas'
import { descricaoDoArtistaNaBusca } from '../../dominio/descricaoDoArtista'
import { chaveDaMusica } from '../../dominio/musicas'
import { tipoDeLancamento } from '../../dominio/tipos'
import { juntar, metaDoArtista } from '../metaDoArtista'
import type {
  AlbumDoUsuario,
  ArtistaDoUsuario,
  MusicaDoUsuario,
} from './fontes'

export type Aba = 'artistas' | 'albuns' | 'musicas'

/** O que a ordem por importância lê (decisão 0103); ausente no que é de fora. */
interface Importancia {
  posicao?: number
  doUsuario?: boolean
}

export interface ResultadoDeArtista extends Importancia {
  aba: 'artistas'
  mbid: string
  nome: string
  desambiguacao?: string
  /** "Reino Unido • Banda"; vazio quando não há país nem tipo. */
  meta: string
  /** Nome do arquivo da foto no Commons. */
  foto?: string
  /** O disco que o texto nomeia: por que este artista apareceu (0078). */
  disco?: string
}

export interface ResultadoDeAlbum extends Importancia {
  aba: 'albuns'
  mbid: string
  nome: string
  /** "1997 • Radiohead". */
  meta: string
  artista?: string
}

export interface ResultadoDeMusica extends Importancia {
  aba: 'musicas'
  /** A gravação, destacada no álbum. */
  mbid: string
  nome: string
  /** "OK Computer • Radiohead". */
  meta: string
  artista?: string
  /** A mesma música em outra gravação não aparece de novo. */
  chave: string
  artistaMbid: string
  albumMbid: string
  /** Vazia quando só se sabe o disco. */
  edicaoMbid: string
}

export type ResultadoDaBusca =
  ResultadoDeArtista | ResultadoDeAlbum | ResultadoDeMusica

const importancia = ({ posicao, doUsuario }: Importancia): Importancia => ({
  ...(posicao !== undefined && { posicao }),
  ...(doUsuario && { doUsuario }),
})

export function musicaParaMostrar(
  musica: MusicaDoUsuario & Importancia,
): ResultadoDeMusica {
  return {
    aba: 'musicas',
    mbid: musica.mbid,
    nome: musica.nome,
    meta: musica.meta ?? juntar([musica.album, musica.artista]),
    artista: musica.artista,
    ...importancia(musica),
    chave: chaveDaMusica(musica),
    artistaMbid: musica.artistaMbid,
    albumMbid: musica.albumMbid,
    edicaoMbid: musica.edicaoMbid,
  }
}

/** Onde a linha leva; a música abre no álbum, com a faixa destacada. */
export function enderecoDoResultado(resultado: ResultadoDaBusca): string {
  if (resultado.aba === 'artistas') return `/artista/${resultado.mbid}`
  if (resultado.aba === 'albuns') return `/album/${resultado.mbid}`
  const { albumMbid, edicaoMbid, mbid } = resultado
  // Sem a edição, o disco abre na original (decisão 0103).
  const edicao = edicaoMbid ? `edicao=${edicaoMbid}&` : ''
  return `/album/${albumMbid}?${edicao}faixa=${mbid}`
}

export function artistaDoIndice(
  artista: ArtistaDoUsuario & Importancia,
): ResultadoDeArtista {
  return {
    aba: 'artistas',
    mbid: artista.mbid,
    nome: artista.nome,
    desambiguacao: artista.desambiguacao,
    meta: artista.meta ?? metaDoArtista(artista.pais, artista.tipo),
    foto: artista.foto,
    ...importancia(artista),
  }
}

export function artistaDoMusicBrainz(
  artista: ArtistaDaBuscaMB,
): ResultadoDeArtista {
  return {
    aba: 'artistas',
    mbid: artista.id,
    nome: artista.name,
    desambiguacao: artista.disambiguation || undefined,
    meta: metaDoArtista(artista.country, artista.type),
  }
}

/**
 * Artistas de propósito especial do MusicBrainz ([unknown], [no artist],
 * Various Artists…): servem para catalogar discos sem artista definido e
 * não têm obra para percorrer. Além destes MBIDs fixos, todos trazem
 * "Special Purpose" na desambiguação.
 */
const ARTISTAS_ESPECIAIS = new Set([
  '125ec42a-7229-4250-afc5-e057484327fe', // [unknown]
  'eec63d3c-3308-4fc5-bc59-bd4d0be0b4a7', // [no artist]
  '89ad4ac3-39f7-470e-963a-56509c546377', // Various Artists
  'f731ccc4-e22a-43af-a747-64213329e088', // [anonymous]
  '9be7f096-97ec-4615-8957-8d40b5dcbc41', // [traditional]
  '33cf029c-63b0-41a0-9855-be2a3665fb3b', // [data]
  '314e1c25-dde7-4e4d-b2f4-0a7b9f7c56dc', // [dialogue]
])

export function artistaEspecial(
  artista: Pick<ArtistaDaBuscaMB, 'id' | 'disambiguation'>,
): boolean {
  return (
    ARTISTAS_ESPECIAIS.has(artista.id) ||
    /special purpose/i.test(artista.disambiguation ?? '')
  )
}

/** Os artistas da busca do MusicBrainz, sem os de propósito especial. */
export function artistasDoMusicBrainz(
  artistas: readonly ArtistaDaBuscaMB[],
): ResultadoDeArtista[] {
  return artistas
    .filter((artista) => !artistaEspecial(artista))
    .map(artistaDoMusicBrainz)
}

export function albumDoIndice(
  album: AlbumDoUsuario & Importancia,
): ResultadoDeAlbum {
  return {
    aba: 'albuns',
    mbid: album.mbid,
    nome: album.nome,
    meta: album.meta ?? juntar([album.ano, album.artista]),
    artista: album.artista,
    ...importancia(album),
  }
}

/** Só os discos originais (história 9); o resto da resposta fica de fora. */
export function albunsDoMusicBrainz(
  grupos: readonly AlbumDaBuscaMB[],
): ResultadoDeAlbum[] {
  return grupos
    .filter((grupo) => tipoDeLancamento(grupo) === 'estudio')
    .map((grupo) => ({
      aba: 'albuns',
      mbid: grupo.id,
      nome: grupo.title,
      meta: juntar([
        anoDe(grupo['first-release-date']),
        (grupo['artist-credit'] ?? [])
          .map((c) => c.name + (c.joinphrase ?? ''))
          .join(''),
      ]),
    }))
}

/** Um nome guardado no servidor da Discoteca (decisão 0077). */
export function resultadoDoCatalogo(
  achado: NomeDoCatalogo,
): ResultadoDeArtista | ResultadoDeAlbum {
  return achado.artista === null
    ? {
        aba: 'artistas',
        mbid: achado.id,
        nome: achado.nome,
        desambiguacao: achado.desambiguacao ?? undefined,
        meta: metaDoArtista(achado.pais, achado.tipo_do_artista),
      }
    : {
        aba: 'albuns',
        mbid: achado.id,
        nome: achado.nome,
        meta: juntar([achado.ano, achado.artista]),
      }
}

/** A descrição que diferencia o artista, em português (decisão 0075). */
export function descricaoDoResultado(
  resultado: ResultadoDaBusca,
): string | undefined {
  return resultado.aba === 'artistas' && resultado.desambiguacao
    ? descricaoDoArtistaNaBusca(resultado.desambiguacao, resultado.meta)
    : undefined
}

/** A linha de baixo; a do artista diz também o disco que o trouxe. */
export function metadadoDoResultado(resultado: ResultadoDaBusca): string {
  return resultado.aba === 'artistas' && resultado.disco
    ? juntar([resultado.meta, `Disco: ${resultado.disco}`])
    : resultado.meta
}

/** O nome acessível da linha: nome, desambiguação e metadado. */
export function nomeAcessivel(resultado: ResultadoDaBusca): string {
  const partes = [resultado.nome]
  const descricao = descricaoDoResultado(resultado)
  if (descricao) partes.push(descricao)
  const metadado = metadadoDoResultado(resultado)
  if (metadado) partes.push(metadado)
  return partes.join(', ')
}

/**
 * A foto do Commons na largura pedida; o padrão, 88px, é o dobro da linha de
 * resultado, para telas densas.
 */
export function enderecoDaFoto(arquivo: string, largura = 88): string {
  // A que a comunidade enviou já vem inteira (decisão 0088).
  if (arquivo.startsWith('data:image/jpeg;')) return arquivo
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arquivo)}?width=${largura}`
}

/** A capa do disco original no Cover Art Archive, em 250px. */
export function enderecoDaCapa(
  releaseGroup: string,
  lado: LadoDaCapa = 250,
): string {
  return `https://coverartarchive.org/release-group/${releaseGroup}/front-${lado}`
}
