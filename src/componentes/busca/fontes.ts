// De onde a busca tira os resultados (decisão 0007): o índice local, os itens
// do usuário e o MusicBrainz. O app usa as instâncias de src/api; os testes
// passam as suas pelo <App busca={…}>.

import { createContext, useContext } from 'react'
import { indice, musicbrainz, wikidata, wikipedia } from '../../api'
import type { AlbumDoIndice, ArtistaDoIndice, Indice } from '../../api/indice'
import type { MusicBrainz } from '../../api/musicbrainz'
import type { Wikidata } from '../../api/wikidata'
import type { Wikipedia } from '../../api/wikipedia'

/** Um artista da história do usuário, no formato do índice; posição opcional. */
export type ArtistaDoUsuario = Pick<
  ArtistaDoIndice,
  'mbid' | 'nome' | 'nomeSemAcentos'
> &
  Partial<ArtistaDoIndice>

/** Um álbum da história do usuário, no formato do índice; o resto opcional. */
export type AlbumDoUsuario = Pick<
  AlbumDoIndice,
  'mbid' | 'nome' | 'nomeSemAcentos'
> &
  Partial<AlbumDoIndice>

/**
 * Artistas com jornada ou Quero ouvir, discos com escuta ou situação, faixas
 * com ♥ e resultados abertos antes (fase-1.md, Busca, "Camada local"). Começa
 * vazio: a F1-7, a F1-8 e a F1-9 acrescentam as suas fontes.
 */
export interface ItensDoUsuario {
  artistas: readonly ArtistaDoUsuario[]
  albuns: readonly AlbumDoUsuario[]
}

export interface FontesDaBusca {
  indice: Indice
  musicbrainz: MusicBrainz
  /** A foto dos artistas que não a têm no índice (decisão 0016). */
  wikidata: Wikidata
  /** A biografia do artista (aba Biografia). */
  wikipedia: Wikipedia
  itensDoUsuario: ItensDoUsuario
  /**
   * Depois de quanto tempo sem resposta do MusicBrainz o aviso passa a dizer
   * que está demorando; padrão de 6 s. Os testes usam um tempo curto.
   */
  avisoDeDemoraMs?: number
}

const PADRAO: FontesDaBusca = {
  indice,
  musicbrainz,
  wikidata,
  wikipedia,
  itensDoUsuario: { artistas: [], albuns: [] },
}

export const ContextoBusca = createContext<FontesDaBusca>(PADRAO)

export function useFontesDaBusca(): FontesDaBusca {
  return useContext(ContextoBusca)
}
