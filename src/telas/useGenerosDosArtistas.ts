import { useQueries } from '@tanstack/react-query'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import type { ArtistaOuvido, GeneroDoArtista } from '../dominio/perfil'

/**
 * Os gêneros de cada artista, pela consulta `artista` da página do artista
 * (o que já foi aberto vem do cache). Usado pelo Perfil e por Seus números.
 */
export function useGenerosDosArtistas(artistas: readonly ArtistaOuvido[]): {
  generos: ReadonlyMap<string, readonly GeneroDoArtista[]>
  lidos: number
} {
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueries({
    queries: artistas.map((a) => ({
      queryKey: ['artista', a.artistaId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        musicbrainz.artista(a.artistaId, { signal }),
      staleTime: Infinity,
      retry: 1,
    })),
  })
  const generos = new Map<string, readonly GeneroDoArtista[]>()
  artistas.forEach((a, i) => {
    const dado = consultas[i].data?.dado
    if (dado) generos.set(a.artistaId, dado.genres ?? [])
  })
  return { generos, lidos: consultas.filter((c) => !c.isPending).length }
}
