import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { discosDaDiscografia } from '../../dominio/discografia'

/**
 * A discografia do artista em ordem de lançamento, uma consulta só para a
 * Visão geral e a aba Discografia. `total` é o que o MusicBrainz tem, que
 * pode passar dos discos lidos (LIMITE_DA_DISCOGRAFIA).
 */
export function useDiscografia(mbid: string, ativa = true) {
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  return useQuery({
    queryKey: ['discografia', mbid],
    enabled: ativa,
    queryFn: ({ signal }) =>
      musicbrainz.discografia(mbid, {
        signal,
        // O mesmo pedido da página do artista, que pode já ter saído.
        artista: async () =>
          (
            await consultas.ensureQueryData({
              queryKey: ['artista', mbid],
              queryFn: ({ signal }) => musicbrainz.artista(mbid, { signal }),
            })
          ).dado,
      }),
    select: (r) => ({
      discos: discosDaDiscografia(r.dado.grupos),
      total: r.dado.total,
      /** A página do artista na Apple, se os discos vieram de lá (0080). */
      daLoja: r.dado.daLoja,
    }),
  })
}
