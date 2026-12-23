import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import type { RetratoDeAlbum } from '../../dados/banco'
import { edicoesDoAlbum } from '../../dominio/edicoes'
import { duracaoDaEdicao, faixasDaEdicao } from '../../dominio/faixas'

/**
 * A duração da edição original de cada disco (Fase 3, tempo ouvido), pelas
 * mesmas consultas do Álbum (`edicoes` e `faixas`), em cache e na fila de
 * 1 req/s. No mapa: undefined = ainda chegando; null = sem duração (o
 * MusicBrainz não tem, ou não respondeu).
 */
export function useDuracoes(
  discos: readonly RetratoDeAlbum[],
): ReadonlyMap<string, number | null | undefined> {
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const resultados = useQueries({
    queries: discos.map((disco) => ({
      queryKey: ['duracao', disco.albumId],
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const edicoes = await consultas.fetchQuery({
          queryKey: ['edicoes', disco.albumId],
          queryFn: () => musicbrainz.edicoes(disco.albumId, { signal }),
          staleTime: Infinity,
        })
        const { original } = edicoesDoAlbum(
          edicoes.dado,
          disco.data ?? (disco.ano === null ? null : String(disco.ano)),
        )
        if (!original) return null
        const faixas = await consultas.fetchQuery({
          queryKey: ['faixas', original.edicao.id],
          queryFn: () => musicbrainz.faixas(original.edicao.id, { signal }),
          staleTime: Infinity,
        })
        return duracaoDaEdicao(faixasDaEdicao(faixas.dado))
      },
      staleTime: Infinity,
      retry: 1,
    })),
  })
  return new Map(
    discos.map((disco, i) => {
      const r = resultados[i]
      return [disco.albumId, r.isError ? null : r.data] as const
    }),
  )
}
