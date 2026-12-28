import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useFotosDaComunidade } from '../conta/useCorrecoes'
import { useFontesDaBusca } from './busca/fontes'

/** Quantos artistas vão em cada consulta: o endereço tem limite de tamanho. */
const POR_CONSULTA = 50

/**
 * As fotos de uma lista de artistas, por MBID (decisão 0076). A falha não vira
 * aviso: quem ficou sem foto aparece com as iniciais.
 */
export function useFotosDosArtistas(ids: readonly string[]) {
  const { wikidata } = useFontesDaBusca()
  const daComunidade = useFotosDaComunidade(ids)
  const { data, isLoading } = useQuery({
    queryKey: ['fotos-dos-artistas', ids],
    queryFn: async ({ signal }) => {
      const lotes: string[][] = []
      for (let i = 0; i < ids.length; i += POR_CONSULTA)
        lotes.push(ids.slice(i, i + POR_CONSULTA))
      const respostas = await Promise.allSettled(
        lotes.map((lote) => wikidata.fotosDosArtistas(lote, { signal })),
      )
      const boas = respostas.filter((r) => r.status === 'fulfilled')
      // Sem nenhuma, a consulta falha e a próxima visita tenta de novo.
      if (boas.length === 0)
        throw (respostas[0] as PromiseRejectedResult).reason
      return new Map(boas.flatMap((r) => [...r.value.dado]))
    },
    enabled: ids.length > 0,
    staleTime: Infinity,
    // Marcar mais um artista não apaga as fotos que já estão na tela.
    placeholderData: keepPreviousData,
  })
  // A da comunidade só entra onde a fonte não tem nenhuma (decisão 0088).
  const fotos =
    daComunidade.size > 0 ? new Map([...daComunidade, ...(data ?? [])]) : data
  return { fotos, carregando: isLoading }
}
