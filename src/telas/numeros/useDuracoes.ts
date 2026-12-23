import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import type { RetratoDeAlbum } from '../../dados/banco'
import { edicoesDoAlbum } from '../../dominio/edicoes'
import { duracaoDaEdicao, faixasDaEdicao } from '../../dominio/faixas'
import type { Duracao } from '../../dominio/numeros'

/**
 * A duração da edição original de cada disco (Fase 3, tempo ouvido), pelas
 * mesmas consultas do Álbum (`edicoes` e `faixas`), em cache e na fila de
 * 1 req/s. No mapa, undefined = ainda chegando (veja `Duracao`).
 */
export function useDuracoes(discos: readonly RetratoDeAlbum[]): {
  duracoes: ReadonlyMap<string, Duracao | undefined>
  tentarDeNovo: () => void
} {
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const resultados = useQueries({
    queries: discos.map((disco) => ({
      queryKey: ['duracao', disco.albumId],
      queryFn: async (): Promise<number | null> => {
        // As consultas de dentro são as do Álbum: cada uma usa o próprio
        // sinal, para sair desta tela não cancelar o pedido que o Álbum usa.
        const edicoes = await consultas.fetchQuery({
          queryKey: ['edicoes', disco.albumId],
          queryFn: ({ signal }) =>
            musicbrainz.edicoes(disco.albumId, { signal }),
          staleTime: Infinity,
        })
        const { original } = edicoesDoAlbum(
          edicoes.dado,
          disco.data ?? (disco.ano === null ? null : String(disco.ano)),
        )
        if (!original) return null
        const faixas = await consultas.fetchQuery({
          queryKey: ['faixas', original.edicao.id],
          queryFn: ({ signal }) =>
            musicbrainz.faixas(original.edicao.id, { signal }),
          staleTime: Infinity,
        })
        const discosDaEdicao = faixasDaEdicao(faixas.dado)
        // Sem faixas, o disco fica de fora, em vez de somar zero.
        if (discosDaEdicao.every((d) => d.faixas.length === 0)) return null
        return duracaoDaEdicao(discosDaEdicao)
      },
      staleTime: Infinity,
      retry: 1,
    })),
  })
  return {
    duracoes: new Map(
      discos.map((disco, i) => {
        const r = resultados[i]
        return [disco.albumId, r.isError ? ('erro' as const) : r.data] as const
      }),
    ),
    tentarDeNovo: () => {
      for (const r of resultados) if (r.isError) void r.refetch()
    },
  }
}
