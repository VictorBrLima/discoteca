import {
  useQueries,
  useQuery,
  useQueryClient,
  type QueryFunctionContext,
} from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import { comDatasDaComunidade } from '../../dominio/completarArtista'
import { discosDaDiscografia } from '../../dominio/discografia'

/**
 * A discografia do artista em ordem de lançamento, uma consulta só para a
 * Visão geral e a aba Discografia. `total` é o que o MusicBrainz tem, que
 * pode passar dos discos lidos (LIMITE_DA_DISCOGRAFIA).
 */
export function useDiscografia(mbid: string, ativa = true) {
  const consulta = useConsultaDaDiscografia()
  return useQuery({ ...consulta(mbid), enabled: ativa })
}

/** As discografias de vários artistas, na ordem dos MBIDs. */
export function useDiscografias(mbids: readonly string[]) {
  const consulta = useConsultaDaDiscografia()
  return useQueries({ queries: mbids.map(consulta) })
}

function useConsultaDaDiscografia() {
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const { doDisco } = useMapaDeCorrecoes()
  const ler = (mbid: string, signal: AbortSignal) =>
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
    })
  return (mbid: string) => ({
    queryKey: ['discografia', mbid],
    queryFn: ({ signal }: QueryFunctionContext) => ler(mbid, signal),
    select: (r: Awaited<ReturnType<typeof ler>>) => ({
      // A data que a comunidade confirmou, num disco da loja (decisão 0088).
      discos: discosDaDiscografia(
        r.dado.daLoja
          ? comDatasDaComunidade(r.dado.grupos, (id) => doDisco(id).data)
          : r.dado.grupos,
      ),
      total: r.dado.total,
      /** A página do artista na Apple, se os discos vieram de lá (0080). */
      daLoja: r.dado.daLoja,
    }),
  })
}
