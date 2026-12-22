import { useQuery } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { discosDaDiscografia } from '../../dominio/discografia'

/**
 * A discografia do artista em ordem de lançamento, uma consulta só para a
 * Visão geral e a aba Discografia. `total` é o que o MusicBrainz tem, que
 * pode passar dos discos lidos (LIMITE_DA_DISCOGRAFIA).
 */
export function useDiscografia(mbid: string, ativa = true) {
  const { musicbrainz } = useFontesDaBusca()
  return useQuery({
    queryKey: ['discografia', mbid],
    enabled: ativa,
    queryFn: ({ signal }) => musicbrainz.discografia(mbid, { signal }),
    select: (r) => ({
      discos: discosDaDiscografia(r.dado.grupos),
      total: r.dado.total,
    }),
  })
}
