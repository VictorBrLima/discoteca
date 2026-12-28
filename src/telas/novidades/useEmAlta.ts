import { useQuery } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { umPorArtista } from '../../dominio/novidades'

/** O Em alta do mundo inteiro, no lugar do código de um país. */
export const MUNDO = 'mundo'

/** Um disco da lista, já sem os repetidos do mesmo artista. */
export interface DiscoEmAlta {
  /** De 1 em diante, sem pular número (decisão 0104). */
  posicao: number
  id: string
  titulo: string
  artista: string
}

const emOrdem = (
  albuns: readonly { id: string; titulo: string; artista: string }[],
): DiscoEmAlta[] =>
  albuns.map(({ id, titulo, artista }, i) => ({
    posicao: i + 1,
    id,
    titulo,
    artista,
  }))

/**
 * Os discos em alta no mundo ou num país ("br"), um por artista ou grupo.
 * `albuns` fica indefinido enquanto a lista carrega, e vazio quando o recorte
 * não tem nenhum. `geradoEm` só existe nos países.
 */
export function useEmAlta(recorte: string): {
  albuns?: DiscoEmAlta[]
  falhou: boolean
  geradoEm?: string
} {
  const { listenbrainz, indice, wikidata } = useFontesDaBusca()
  const noMundo = recorte === MUNDO
  const mundo = useQuery({
    queryKey: ['em-alta'],
    queryFn: ({ signal }) => listenbrainz.emAltaNaSemana({ signal }),
    staleTime: Infinity,
    enabled: noMundo,
  })
  const deQuem = [
    ...new Set(mundo.data?.dado.albuns.flatMap((a) => a.artistaId ?? []) ?? []),
  ]
  // Para os discos de um grupo e os dos integrantes contarem como um.
  const grupos = useQuery({
    queryKey: ['grupos', deQuem],
    queryFn: async ({ signal }) =>
      (await wikidata.gruposDosArtistas(deQuem, { signal })).dado,
    staleTime: Infinity,
    enabled: noMundo && deQuem.length > 0,
  })
  const paises = useQuery({
    queryKey: ['em-alta-por-pais'],
    queryFn: ({ signal }) => indice.emAltaPorPais({ signal }),
    staleTime: Infinity,
    retry: false,
    enabled: !noMundo,
  })

  if (noMundo) {
    const albuns = mundo.data?.dado.albuns
    return {
      falhou: mundo.isError,
      albuns:
        !albuns || grupos.isLoading
          ? undefined
          : emOrdem(
              umPorArtista(
                albuns.map((a) => ({
                  ...a,
                  grupos: a.artistaId
                    ? grupos.data?.get(a.artistaId)
                    : undefined,
                })),
              ),
            ),
    }
  }
  const pais = paises.data?.paises.find((p) => p.codigo === recorte)
  return {
    falhou: paises.isError,
    geradoEm: paises.data?.geradoEm,
    albuns:
      paises.data &&
      emOrdem(
        umPorArtista(pais?.albuns ?? []).map((a) => ({ ...a, id: a.albumId })),
      ),
  }
}
