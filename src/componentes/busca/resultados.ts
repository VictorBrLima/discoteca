// As linhas de resultado da busca, montadas a partir do índice, dos itens do
// usuário ou do MusicBrainz, já com os textos em português.

import type { AlbumDaBuscaMB, ArtistaDaBuscaMB } from '../../api/musicbrainz'
import { anoDe } from '../../dominio/datas'
import { tipoDeLancamento } from '../../dominio/tipos'
import type { AlbumDoUsuario, ArtistaDoUsuario } from './fontes'

export type Aba = 'artistas' | 'albuns'

export interface ResultadoDeArtista {
  aba: 'artistas'
  mbid: string
  nome: string
  desambiguacao?: string
  /** "Reino Unido • Banda"; vazio quando não há país nem tipo. */
  meta: string
  /** Nome do arquivo da foto no Commons. */
  foto?: string
}

export interface ResultadoDeAlbum {
  aba: 'albuns'
  mbid: string
  nome: string
  /** "1997 • Radiohead". */
  meta: string
}

export type ResultadoDaBusca = ResultadoDeArtista | ResultadoDeAlbum

const REGIOES = new Intl.DisplayNames(['pt-BR'], { type: 'region' })

/** O nome do país em português; códigos que não são de país ("XW") somem. */
function nomeDoPais(codigo: string | null | undefined): string | undefined {
  if (!codigo) return undefined
  try {
    const nome = REGIOES.of(codigo)
    return nome && nome !== codigo ? nome : undefined
  } catch {
    return undefined
  }
}

/** Os tipos de artista do MusicBrainz em português; "Other" fica sem texto. */
const TIPOS: Record<string, string> = {
  Person: 'Pessoa',
  Group: 'Banda',
  Orchestra: 'Orquestra',
  Choir: 'Coro',
  Character: 'Personagem',
}

const juntar = (partes: Array<string | number | null | undefined>) =>
  partes.filter((p) => p !== undefined && p !== null && p !== '').join(' • ')

export function artistaDoIndice(artista: ArtistaDoUsuario): ResultadoDeArtista {
  return {
    aba: 'artistas',
    mbid: artista.mbid,
    nome: artista.nome,
    desambiguacao: artista.desambiguacao,
    meta: juntar([nomeDoPais(artista.pais), TIPOS[artista.tipo ?? '']]),
    foto: artista.foto,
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
    meta: juntar([nomeDoPais(artista.country), TIPOS[artista.type ?? '']]),
  }
}

export function albumDoIndice(album: AlbumDoUsuario): ResultadoDeAlbum {
  return {
    aba: 'albuns',
    mbid: album.mbid,
    nome: album.nome,
    meta: juntar([album.ano, album.artista]),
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

/** O nome acessível da linha: nome, desambiguação e metadado. */
export function nomeAcessivel(resultado: ResultadoDaBusca): string {
  const partes = [resultado.nome]
  if (resultado.aba === 'artistas' && resultado.desambiguacao)
    partes.push(resultado.desambiguacao)
  if (resultado.meta) partes.push(resultado.meta)
  return partes.join(', ')
}

/** A foto do Commons em 88px, o dobro da linha, para telas densas. */
export function enderecoDaFoto(arquivo: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arquivo)}?width=88`
}

/** A capa do disco original no Cover Art Archive, em 250px. */
export function enderecoDaCapa(releaseGroup: string): string {
  return `https://coverartarchive.org/release-group/${releaseGroup}/front-250`
}
