// A Web API do Spotify (Fase 10, decisão 0039): só o que a fase usa. Fica
// fora do cliente.obter: cada pedido leva o token da pessoa, e quase todos
// gravam (como a conta, decisão 0037). Endereços e limites da Web API de
// dezembro de 2026: /me/library aceita 40 URIs por pedido; as playlists, 100.

import { emLotes, type FaixaDoSpotify } from '../dominio/spotifyFaixas'
import { ErroDoSpotify } from './erros'

const BASE = 'https://api.spotify.com/v1'
/** A espera mais longa que um 429 consegue pedir antes de virar erro. */
const ESPERA_MAXIMA_MS = 30_000

/** Uma faixa das Músicas Curtidas (GET /me/tracks). */
export interface CurtidaDoSpotify {
  uri: string
  /** Sem ISRC, a Discoteca não sabe de que gravação é. */
  isrc: string | null
  nome: string
  artista: string
  album: string
  /** Quando foi curtida (ISO 8601). */
  adicionadaEm: string
}

export interface ApiDoSpotify {
  /** O nome da conta conectada (o display_name). */
  eu(): Promise<{ id: string; nome: string }>
  faixasDoAlbum(albumId: string): Promise<FaixaDoSpotify[]>
  /** A faixa pelo ISRC; null se o Spotify não tem. */
  buscarPorIsrc(isrc: string): Promise<string | null>
  naBiblioteca(uris: readonly string[]): Promise<boolean[]>
  salvar(uris: readonly string[]): Promise<void>
  remover(uris: readonly string[]): Promise<void>
  criarPlaylist(nome: string, descricao: string): Promise<string>
  renomearPlaylist(id: string, nome: string): Promise<void>
  /** Troca todas as faixas da playlist por estas, nesta ordem. */
  trocarFaixas(id: string, uris: readonly string[]): Promise<void>
  /** Todas as Músicas Curtidas, da mais nova à mais antiga; sem as locais. */
  musicasCurtidas(): Promise<CurtidaDoSpotify[]>
}

interface Pedido {
  metodo?: 'GET' | 'PUT' | 'POST' | 'DELETE'
  busca?: Record<string, string>
  corpo?: unknown
}

export function criarApiDoSpotify(
  /** O token; `forcar` pede um renovado (depois de um 401). */
  token: (forcar?: boolean) => Promise<string>,
  {
    buscar = fetch,
    esperar = (ms: number) => new Promise((r) => setTimeout(r, ms)),
  }: {
    buscar?: typeof fetch
    esperar?: (ms: number) => Promise<unknown>
  } = {},
): ApiDoSpotify {
  async function pedir<T>(caminho: string, pedido: Pedido = {}): Promise<T> {
    const url = new URL(BASE + caminho)
    for (const [nome, valor] of Object.entries(pedido.busca ?? {}))
      url.searchParams.set(nome, valor)

    const enviar = async (forcar: boolean) => {
      const acesso = await token(forcar)
      try {
        return await buscar(url, {
          method: pedido.metodo ?? 'GET',
          headers: {
            Authorization: `Bearer ${acesso}`,
            ...(pedido.corpo === undefined
              ? {}
              : { 'Content-Type': 'application/json' }),
          },
          body:
            pedido.corpo === undefined
              ? undefined
              : JSON.stringify(pedido.corpo),
        })
      } catch {
        throw new ErroDoSpotify('sem-rede')
      }
    }

    let resposta = await enviar(false)
    // O token pode ter sido revogado antes de vencer: uma renovação, e só.
    if (resposta.status === 401) resposta = await enviar(true)
    if (resposta.status === 429) {
      const segundos = Number(resposta.headers.get('Retry-After') ?? '1')
      const ms = (Number.isFinite(segundos) ? segundos : 1) * 1000
      if (ms > ESPERA_MAXIMA_MS) throw new ErroDoSpotify('limite', 429)
      await esperar(ms)
      resposta = await enviar(false)
    }
    if (!resposta.ok) {
      const { status } = resposta
      if (status === 401) throw new ErroDoSpotify('sem-sessao', status)
      if (status === 403) throw new ErroDoSpotify('nao-liberada', status)
      if (status === 404) throw new ErroDoSpotify('sumiu', status)
      if (status === 429) throw new ErroDoSpotify('limite', status)
      throw new ErroDoSpotify('fora', status)
    }
    const texto = await resposta.text()
    return (texto ? JSON.parse(texto) : undefined) as T
  }

  const emLotesDe40 = async (
    uris: readonly string[],
    metodo: 'PUT' | 'DELETE',
  ) => {
    for (const lote of emLotes(uris, 40))
      await pedir('/me/library', { metodo, busca: { uris: lote.join(',') } })
  }

  // A conta não muda enquanto os tokens valem: um pedido por API.
  let conta: Promise<{ id: string; nome: string }> | null = null

  return {
    eu() {
      conta ??= pedir<{ id: string; display_name?: string | null }>('/me')
        .then((dado) => ({ id: dado.id, nome: dado.display_name || dado.id }))
        .catch((erro: unknown) => {
          conta = null
          throw erro
        })
      return conta
    },

    async faixasDoAlbum(albumId) {
      const faixas: FaixaDoSpotify[] = []
      for (let offset = 0; ; offset += 50) {
        const pagina = await pedir<{
          items: {
            uri: string
            name: string
            disc_number: number
            track_number: number
          }[]
          next: string | null
        }>(`/albums/${encodeURIComponent(albumId)}/tracks`, {
          busca: { limit: '50', offset: String(offset) },
        })
        for (const f of pagina.items)
          faixas.push({
            uri: f.uri,
            nome: f.name,
            disco: f.disc_number,
            numero: f.track_number,
          })
        if (!pagina.next || pagina.items.length === 0) return faixas
      }
    },

    async musicasCurtidas() {
      const curtidas: CurtidaDoSpotify[] = []
      for (let offset = 0; ; offset += 50) {
        const pagina = await pedir<{
          items: {
            added_at: string
            track: {
              uri?: string | null
              name: string
              is_local?: boolean
              external_ids?: { isrc?: string }
              artists?: { name: string }[]
              album?: { name: string }
            } | null
          }[]
          next: string | null
        }>('/me/tracks', { busca: { limit: '50', offset: String(offset) } })
        for (const { added_at, track } of pagina.items) {
          if (!track?.uri || track.is_local) continue
          curtidas.push({
            uri: track.uri,
            isrc: track.external_ids?.isrc?.toUpperCase() ?? null,
            nome: track.name,
            artista: (track.artists ?? []).map((a) => a.name).join(', '),
            album: track.album?.name ?? '',
            adicionadaEm: added_at,
          })
        }
        if (!pagina.next || pagina.items.length === 0) return curtidas
      }
    },

    async buscarPorIsrc(isrc) {
      const dado = await pedir<{ tracks?: { items: { uri: string }[] } }>(
        '/search',
        { busca: { q: `isrc:${isrc}`, type: 'track', limit: '1' } },
      )
      return dado.tracks?.items[0]?.uri ?? null
    },

    async naBiblioteca(uris) {
      const respostas: boolean[] = []
      for (const lote of emLotes(uris, 40))
        respostas.push(
          ...(await pedir<boolean[]>('/me/library/contains', {
            busca: { uris: lote.join(',') },
          })),
        )
      return respostas
    },

    salvar: (uris) => emLotesDe40(uris, 'PUT'),
    remover: (uris) => emLotesDe40(uris, 'DELETE'),

    async criarPlaylist(nome, descricao) {
      const dado = await pedir<{ id: string }>('/me/playlists', {
        metodo: 'POST',
        corpo: { name: nome, public: false, description: descricao },
      })
      return dado.id
    },

    async renomearPlaylist(id, nome) {
      await pedir(`/playlists/${encodeURIComponent(id)}`, {
        metodo: 'PUT',
        corpo: { name: nome },
      })
    },

    async trocarFaixas(id, uris) {
      const [primeiro = [], ...resto] = emLotes(uris, 100)
      const caminho = `/playlists/${encodeURIComponent(id)}/items`
      // O PUT troca tudo pelas primeiras 100; o resto entra no fim.
      await pedir(caminho, { metodo: 'PUT', corpo: { uris: primeiro } })
      for (const lote of resto)
        await pedir(caminho, { metodo: 'POST', corpo: { uris: lote } })
    },
  }
}
