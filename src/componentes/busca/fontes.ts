// De onde a busca tira os resultados (decisão 0007): o índice local, os itens
// do usuário e o MusicBrainz. O app usa as instâncias de src/api; os testes
// passam as suas pelo <App busca={…}>.

import { createContext, useContext } from 'react'
import {
  ErroApi,
  naoExisteNaFonte,
  apple,
  capas,
  catalogo,
  indice,
  listenbrainz,
  musicbrainz,
  salvos,
  wikidata,
  wikipedia,
} from '../../api'
import type { Apple } from '../../api/apple'
import type { Capas } from '../../api/capas'
import type { Catalogo } from '../../api/catalogo'
import type {
  AlbumDoIndice,
  ArtistaDoIndice,
  Indice,
  MusicaDoIndice,
} from '../../api/indice'
import type { ListenBrainz } from '../../api/listenbrainz'
import type { MusicBrainz } from '../../api/musicbrainz'
import type { Salvos } from '../../api/salvos'
import type { Wikidata } from '../../api/wikidata'
import type { Wikipedia } from '../../api/wikipedia'

/**
 * Um artista da história do usuário, no formato do índice; posição opcional.
 * `meta`, de um resultado aberto antes, vale no lugar de país e tipo.
 */
export type ArtistaDoUsuario = Pick<
  ArtistaDoIndice,
  'mbid' | 'nome' | 'nomeSemAcentos'
> &
  Partial<ArtistaDoIndice> & { meta?: string }

/**
 * Um álbum da história do usuário, no formato do índice; o resto opcional.
 * `meta`, de um resultado aberto antes, vale no lugar de ano e artista.
 */
export type AlbumDoUsuario = Pick<
  AlbumDoIndice,
  'mbid' | 'nome' | 'nomeSemAcentos'
> &
  Partial<AlbumDoIndice> & { meta?: string }

/**
 * Uma faixa com ♥ ou uma música aberta antes, no formato do índice. `meta`,
 * de um resultado aberto antes, vale no lugar de álbum e artista.
 */
export type MusicaDoUsuario = Omit<MusicaDoIndice, 'posicao'> & {
  posicao?: number
  meta?: string
}

/**
 * Artistas com jornada ou Quero ouvir, discos com escuta ou situação, faixas
 * com ♥ e resultados abertos antes (fase-1.md, Busca, "Camada local"). Vêm
 * do banco do usuário: ver itensDoUsuario.ts.
 */
export interface ItensDoUsuario {
  artistas: readonly ArtistaDoUsuario[]
  albuns: readonly AlbumDoUsuario[]
  musicas: readonly MusicaDoUsuario[]
}

export interface FontesDaBusca {
  indice: Indice
  musicbrainz: MusicBrainz
  /** A foto dos artistas que não a têm no índice (decisão 0016). */
  wikidata: Wikidata
  /** A biografia do artista (aba Biografia). */
  wikipedia: Wikipedia
  /** As Primeiras impressões (aba Jornada). */
  listenbrainz: ListenBrainz
  /** Os nomes guardados no servidor (decisão 0077); sem ele, ausente. */
  catalogo?: Pick<Catalogo, 'buscar'> & Partial<Pick<Catalogo, 'aindaNaoTem'>>
  /** As capas dos discos da Apple (0080) e os links pelo código (0086). */
  apple?: Pick<Apple, 'capa'> & Partial<Pick<Apple, 'porCodigo'>>
  /** Onde está a capa de cada disco; sem isto, no Cover Art Archive. */
  capas?: Capas
  /** Quais artistas e discos abrem sem internet (decisão 0099). */
  salvos?: Salvos
  /**
   * Depois de quanto tempo sem resposta do MusicBrainz o aviso passa a dizer
   * que está demorando; padrão de 6 s. Os testes usam um tempo curto.
   */
  avisoDeDemoraMs?: number
  /** A espera antes de repetir sozinha uma busca que falhou; padrão de 1,5 s. */
  esperaDaRepeticaoMs?: number
}

const ESPERA_DA_REPETICAO_MS = 1500

/**
 * A busca que falha se repete sozinha uma vez (decisão 0098), além das novas
 * tentativas de cada pedido. Sem rede no aparelho, repetir não adianta.
 */
export const repetirUmaVez = (espera = ESPERA_DA_REPETICAO_MS) => ({
  retry: (falhas: number, erro: Error) =>
    falhas < 1 &&
    erro instanceof ErroApi &&
    !naoExisteNaFonte(erro) &&
    navigator.onLine,
  retryDelay: espera,
})

const PADRAO: FontesDaBusca = {
  indice,
  musicbrainz,
  wikidata,
  wikipedia,
  listenbrainz,
  catalogo,
  capas,
  apple,
  salvos,
}

export const ContextoBusca = createContext<FontesDaBusca>(PADRAO)

export function useFontesDaBusca(): FontesDaBusca {
  return useContext(ContextoBusca)
}
