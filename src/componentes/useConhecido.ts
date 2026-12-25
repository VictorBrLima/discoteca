import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { AlbumMB, MusicBrainz } from '../api/musicbrainz'
import type { BancoDoUsuario } from '../dados/banco'
import {
  lerAlbumConhecido,
  lerArtistaConhecido,
  type ArtistaConhecido,
} from '../dados/conhecidos'
import { useBanco } from '../dados/contextoBanco'
import { useFontesDaBusca } from './busca/fontes'

/** A consulta do disco; `prioridade` só vale para quem a dispara. */
export const consultaDoAlbum = (
  musicbrainz: MusicBrainz,
  id: string,
  prioridade: 'alta' | 'baixa' = 'alta',
) => ({
  queryKey: ['album', id],
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    musicbrainz.album(id, { signal, prioridade }),
})

/**
 * O disco como a Discoteca já o conhece (decisão 0055): undefined enquanto
 * lê, uns milissegundos, e null sem nada. Neste caso, já pede o disco ao
 * MusicBrainz, para o título passar na frente das edições na fila.
 */
export function useAlbumConhecido(id: string): AlbumMB | null | undefined {
  const { musicbrainz } = useFontesDaBusca()
  return useLido(id, async (consultas, banco) => {
    const conhecido = await lerAlbumConhecido(id, { consultas, banco })
    if (!conhecido)
      void consultas.prefetchQuery(consultaDoAlbum(musicbrainz, id))
    return conhecido
  })
}

/** O artista como a Discoteca já o conhece; undefined enquanto lê. */
export function useArtistaConhecido(
  mbid: string,
): ArtistaConhecido | null | undefined {
  return useLido(mbid, (consultas, banco) =>
    lerArtistaConhecido(mbid, { consultas, banco }),
  )
}

/** Lê uma vez por id: o que chegar depois vem da própria consulta. */
function useLido<T>(
  id: string,
  ler: (consultas: QueryClient, banco: BancoDoUsuario) => Promise<T | null>,
): T | null | undefined {
  const consultas = useQueryClient()
  const banco = useBanco()
  const [lido, setLido] = useState<{ id: string; valor: T | null }>()
  useEffect(() => {
    let ligado = true
    ler(consultas, banco)
      // Sem o banco, a página espera o MusicBrainz, como antes.
      .catch(() => null)
      .then((valor) => {
        if (ligado) setLido({ id, valor })
      })
    return () => {
      ligado = false
    }
    // `ler` muda a cada render, mas só depende do id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, consultas, banco])
  return lido?.id === id ? lido.valor : undefined
}
