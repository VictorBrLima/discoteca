// Com o Spotify conectado, leva à conta de lá o que mudou na Discoteca
// (Fase 10, decisão 0039): ao abrir o app e alguns segundos depois de cada
// mudança nas faixas ♥ ou nas listas, deste aparelho ou de outro.

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef } from 'react'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import { useSpotify } from '../spotify/useSpotify'
import { useBanco } from './contextoBanco'
import {
  sincronizarCurtidas,
  sincronizarListas,
  type DependenciasDoSpotify,
} from './spotify'

/** Espera as mudanças pararem: marcar várias faixas seguidas vira uma rodada. */
const ESPERA_MS = 3000

/** O banco, o MusicBrainz e a API; null sem o Spotify conectado. */
export function useDependenciasDoSpotify(): DependenciasDoSpotify | null {
  const banco = useBanco()
  const { musicbrainz } = useFontesDaBusca()
  const { api, ativo } = useSpotify()
  return useMemo(
    () => (api ? { banco, musicbrainz, api, ativo } : null),
    [api, ativo, banco, musicbrainz],
  )
}

export function useSpotifyAoAbrir(): void {
  const banco = useBanco()
  const deps = useDependenciasDoSpotify()
  const rodando = useRef<Promise<void> | null>(null)
  const deNovo = useRef(false)

  // O que, mudando, pede uma rodada. Fica de fora o que a própria rodada grava.
  const marca = useLiveQuery(async () => {
    const [favoritas, listas, itens, playlists, curtidas] = await Promise.all([
      banco.favoritas.toCollection().primaryKeys(),
      banco.listas.toArray(),
      banco.itensLista.toCollection().primaryKeys(),
      banco.configuracoes.get('playlistsDoSpotify'),
      banco.configuracoes.get('spotifyCurtidas'),
    ])
    return JSON.stringify([
      favoritas.sort(),
      listas.map((l) => `${l.id}:${l.nome}`).sort(),
      itens.sort(),
      playlists?.valor ?? null,
      (curtidas?.valor as { ligado?: boolean } | undefined)?.ligado ?? false,
    ])
  }, [banco])

  useEffect(() => {
    if (!deps || marca === undefined) return
    const rodar = async () => {
      if (rodando.current) {
        deNovo.current = true
        return
      }
      rodando.current = (async () => {
        do {
          deNovo.current = false
          await sincronizarCurtidas(deps)
          await sincronizarListas(deps)
        } while (deNovo.current)
      })()
        // Sem rede, fora do ar ou sem sessão: a próxima mudança tenta de novo,
        // e a sessão perdida já desliga o Spotify na tela.
        .catch(() => undefined)
        .finally(() => {
          rodando.current = null
        })
    }
    const espera = setTimeout(() => void rodar(), ESPERA_MS)
    return () => clearTimeout(espera)
  }, [deps, marca])
}
