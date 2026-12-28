// Primeiras impressões (histórias 30 a 32, decisões 0005 e 0021): as faixas e
// o álbum mais ouvidos do artista, pelo ListenBrainz, sem chave. A resposta
// traz tudo o que o artista gravou (mais de 1 MB); só o resumo vai para o
// cache.

import { normalizar } from '../dominio/texto'
import type { Cliente, Pedido, Resultado } from './cliente'
import type { DiscoConhecido } from './wikidata'

const BASE = 'https://api.listenbrainz.org/1/popularity'
const ESTATISTICAS = 'https://api.listenbrainz.org/1/stats/sitewide'
const PARECIDOS = 'https://labs.api.listenbrainz.org/similar-artists/json'
/** O algoritmo que a página de artista do ListenBrainz usa. */
const ALGORITMO =
  'session_based_days_7500_session_300_contribution_5_threshold_10_limit_100_filter_True_skip_30'
/** Quantos de cada lista o Início mostra; pede a mais porque há itens sem id. */
const EM_ALTA = 5

/** Quantas faixas o bloco mostra. */
const QUANTAS_FAIXAS = 5

interface GravacaoLB {
  recording_mbid: string
  recording_name: string
  release_name?: string | null
}

export interface FaixaPopular {
  /** A gravação no MusicBrainz. */
  id: string
  titulo: string
  disco: string | null
}

type Opcoes = Pick<Pedido, 'prioridade' | 'signal'>

export interface AlbumEmAlta {
  /** O release group no MusicBrainz. */
  id: string
  titulo: string
  artista: string
  /** O primeiro do crédito; ausente numa cópia guardada de antes da 0055. */
  artistaId?: string
}

export interface ArtistaEmAlta {
  id: string
  nome: string
}

export interface EmAltaNaSemana {
  albuns: AlbumEmAlta[]
  artistas: ArtistaEmAlta[]
}

export interface ArtistaParecido {
  id: string
  nome: string
  /**
   * O disco que os Recomendados mostram, quando a lista vem do servidor da
   * Discoteca (decisão 0077); null se o artista não tem álbum conhecido.
   */
  disco?: DiscoConhecido | null
}

/** Os mais ouvidos da semana com id no MusicBrainz, sem repetir. */
function primeirosComId<T extends { id: string | null }>(itens: T[]): T[] {
  const vistos = new Set<string>()
  return itens
    .filter((i) => i.id && !vistos.has(i.id) && vistos.add(i.id))
    .slice(0, EM_ALTA)
}

/** As primeiras; a mesma música em duas gravações conta uma vez. */
function resumirFaixas(resposta: unknown): FaixaPopular[] {
  const porTitulo = new Map<string, FaixaPopular>()
  for (const g of resposta as GravacaoLB[]) {
    if (porTitulo.size === QUANTAS_FAIXAS) break
    const chave = normalizar(g.recording_name)
    if (porTitulo.has(chave)) continue
    porTitulo.set(chave, {
      id: g.recording_mbid,
      titulo: g.recording_name,
      disco: g.release_name ?? null,
    })
  }
  return [...porTitulo.values()]
}

export function criarListenBrainz(cliente: Cliente) {
  return {
    faixasMaisOuvidas(
      artista: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<FaixaPopular[]>> {
      return cliente.obter({
        ...opcoes,
        fonte: 'ListenBrainz',
        tipo: 'listenbrainz',
        url: `${BASE}/top-recordings-for-artist/${artista}`,
        resumir: resumirFaixas,
      })
    },

    /**
     * As escutas de cada gravação, num pedido só, para a ordem da aba Músicas
     * (decisão 0031). Quem não tem escuta fica de fora.
     */
    async escutasDasGravacoes(
      gravacoes: readonly string[],
      opcoes: Opcoes = {},
    ): Promise<Resultado<Map<string, number>>> {
      const r = await cliente.obter<Array<[string, number]>>({
        ...opcoes,
        fonte: 'ListenBrainz',
        tipo: 'listenbrainz',
        grupo: 'busca',
        url: `${BASE}/recording`,
        corpo: { recording_mbids: gravacoes },
        resumir: (resposta) =>
          (
            resposta as Array<{
              recording_mbid: string
              total_listen_count: number | null
            }>
          ).flatMap((g) =>
            g.total_listen_count
              ? [[g.recording_mbid, g.total_listen_count]]
              : [],
          ),
      })
      return { ...r, dado: new Map(r.dado) }
    },

    /**
     * Os álbuns e os artistas mais ouvidos da semana no ListenBrainz (F1-16).
     * Antes de a estatística da semana sair, a resposta vem sem a lista.
     */
    async emAltaNaSemana(
      opcoes: Opcoes = {},
    ): Promise<Resultado<EmAltaNaSemana>> {
      const pedir = <T>(lista: string, resumir: (resposta: unknown) => T) =>
        cliente.obter<T>({
          ...opcoes,
          fonte: 'ListenBrainz',
          tipo: 'novidades',
          url: `${ESTATISTICAS}/${lista}?range=week&count=${EM_ALTA * 4}`,
          resumir,
        })
      const albuns = await pedir(
        'release-groups',
        (resposta) =>
          primeirosComId(
            (
              (
                resposta as {
                  payload?: {
                    release_groups?: Array<{
                      release_group_mbid: string | null
                      release_group_name: string
                      artist_name: string
                      artist_mbids?: string[]
                    }>
                  }
                }
              ).payload?.release_groups ?? []
            ).map((a) => ({
              id: a.release_group_mbid,
              titulo: a.release_group_name,
              artista: a.artist_name,
              ...(a.artist_mbids?.[0] && { artistaId: a.artist_mbids[0] }),
            })),
          ) as AlbumEmAlta[],
      )
      const artistas = await pedir(
        'artists',
        (resposta) =>
          primeirosComId(
            (
              (
                resposta as {
                  payload?: {
                    artists?: Array<{
                      artist_mbid: string | null
                      artist_name: string
                    }>
                  }
                }
              ).payload?.artists ?? []
            ).map((a) => ({
              id: a.artist_mbid,
              nome: a.artist_name,
            })),
          ) as ArtistaEmAlta[],
      )
      return {
        vencido: albuns.vencido || artistas.vencido,
        erro: albuns.erro ?? artistas.erro,
        dado: { albuns: albuns.dado, artistas: artistas.dado },
      }
    },

    /** Os artistas parecidos, do mais ao menos parecido (ListenBrainz Labs). */
    artistasParecidos(
      artista: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<ArtistaParecido[]>> {
      return cliente.obter({
        ...opcoes,
        fonte: 'ListenBrainz',
        tipo: 'listenbrainz',
        pacote: { tipo: 'artista', id: artista },
        url: `${PARECIDOS}?artist_mbids=${artista}&algorithm=${ALGORITMO}`,
        resumir: (resposta) =>
          (resposta as Array<{ artist_mbid: string; name: string }>)
            .slice(0, 20)
            .map((a) => ({ id: a.artist_mbid, nome: a.name })),
      })
    },

    /**
     * As escutas de cada álbum, num pedido só. O endereço que dava os álbuns
     * mais ouvidos de um artista passou a exigir chave (decisão 0076).
     */
    async escutasDosAlbuns(
      albuns: readonly string[],
      opcoes: Opcoes = {},
    ): Promise<Resultado<Map<string, number>>> {
      const r = await cliente.obter<Array<[string, number]>>({
        ...opcoes,
        fonte: 'ListenBrainz',
        tipo: 'listenbrainz',
        url: `${BASE}/release-group`,
        corpo: { release_group_mbids: albuns },
        resumir: (resposta) =>
          (
            resposta as Array<{
              release_group_mbid: string
              total_listen_count: number | null
            }>
          ).flatMap((a) =>
            a.total_listen_count
              ? [[a.release_group_mbid, a.total_listen_count]]
              : [],
          ),
      })
      return { ...r, dado: new Map(r.dado) }
    },
  }
}

export type ListenBrainz = ReturnType<typeof criarListenBrainz>
