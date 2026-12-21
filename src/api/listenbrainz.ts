// Primeiras impressões (histórias 30 a 32, decisões 0005 e 0021): as faixas e
// o álbum mais ouvidos do artista, pelo ListenBrainz, sem chave. A resposta
// traz tudo o que o artista gravou (mais de 1 MB); só o resumo vai para o
// cache.

import { anoDe } from '../dominio/datas'
import { normalizar } from '../dominio/texto'
import type { Cliente, Pedido, Resultado } from './cliente'

const BASE = 'https://api.listenbrainz.org/1/popularity'

/** Quantas faixas o bloco mostra. */
const QUANTAS_FAIXAS = 5

interface GravacaoLB {
  recording_mbid: string
  recording_name: string
  release_name?: string | null
}

interface AlbumLB {
  release_group_mbid: string
  release_group: { name: string; date?: string | null }
}

export interface FaixaPopular {
  /** A gravação no MusicBrainz. */
  id: string
  titulo: string
  disco: string | null
}

export interface AlbumPopular {
  /** O release group no MusicBrainz. */
  id: string
  titulo: string
  ano: number | null
}

type Opcoes = Pick<Pedido, 'prioridade' | 'signal'>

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

function resumirAlbum(resposta: unknown): AlbumPopular | null {
  const [primeiro] = resposta as AlbumLB[]
  if (!primeiro) return null
  return {
    id: primeiro.release_group_mbid,
    titulo: primeiro.release_group.name,
    ano: anoDe(primeiro.release_group.date),
  }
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

    /** null quando o ListenBrainz não tem álbum do artista. */
    albumMaisOuvido(
      artista: string,
      opcoes: Opcoes = {},
    ): Promise<Resultado<AlbumPopular | null>> {
      return cliente.obter({
        ...opcoes,
        fonte: 'ListenBrainz',
        tipo: 'listenbrainz',
        url: `${BASE}/top-release-groups-for-artist/${artista}`,
        resumir: resumirAlbum,
      })
    },
  }
}

export type ListenBrainz = ReturnType<typeof criarListenBrainz>
