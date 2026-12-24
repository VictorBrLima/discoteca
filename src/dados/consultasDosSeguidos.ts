// Os artistas seguidos (Fase 6): ao vivo, do banco, sem rede.

import { useLiveQuery } from 'dexie-react-hooks'
import type { ArtistaSeguido } from './banco'
import { useBanco } from './contextoBanco'

/** Ao vivo, o seguido por último primeiro; undefined enquanto o banco lê. */
export function useSeguidos(): ArtistaSeguido[] | undefined {
  const banco = useBanco()
  return useLiveQuery(
    async () =>
      (await banco.seguidos.toArray()).sort((a, b) =>
        b.seguidoEm.localeCompare(a.seguidoEm),
      ),
    [banco],
  )
}

/** Ao vivo: se o artista é seguido; undefined enquanto o banco lê. */
export function useSegue(artistaId: string): boolean | undefined {
  const banco = useBanco()
  return useLiveQuery(
    async () => (await banco.seguidos.get(artistaId)) !== undefined,
    [banco, artistaId],
  )
}
