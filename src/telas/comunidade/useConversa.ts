// Os comentários por disco nas telas (decisão 0068), com o TanStack Query.

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { ServicoDaConversa } from '../../conta/conversa'
import type { EuNasCorrecoes } from '../../conta/correcoes'
import { useConta } from '../../conta/useConta'

/** A da Comunidade inteira: bloquear alguém também muda os comentários. */
export const RAIZ = 'comunidade'

function useConsulta<T>(
  chave: readonly unknown[],
  ler: (s: ServicoDaConversa) => Promise<T>,
  ativa = true,
) {
  const servico = useConta()?.servico.conversa
  return useQuery({
    queryKey: [RAIZ, 'conversa', ...chave],
    queryFn: () => ler(servico!),
    enabled: servico !== undefined && ativa,
    staleTime: 30_000,
  })
}

export const useConversaDoDisco = (albumId: string) =>
  useConsulta(['disco', albumId], (s) => s.doDisco(albumId))

export const useAvisosDaConversa = () =>
  useConsulta(['avisos'], (s) => s.avisos())

export const useComentariosDenunciados = (ativa = true) =>
  useConsulta(['denunciados'], (s) => s.denunciados(), ativa)

/**
 * As denúncias que esperam pela pessoa dona: as das publicações, que vêm com
 * o lugar dela nas correções, e as dos comentários.
 */
export function useQuantasDenuncias(eu: EuNasCorrecoes | undefined): number {
  const comentarios = useComentariosDenunciados(eu?.papel === 'dono')
  return (eu?.denuncias ?? 0) + (comentarios.data?.length ?? 0)
}

/** Uma ação e, depois dela, a comunidade de novo. */
export function useAcaoNaConversa() {
  const servico = useConta()?.servico.conversa
  const consultas = useQueryClient()
  return useCallback(
    async (acao: (s: ServicoDaConversa) => Promise<void>) => {
      if (!servico) return
      try {
        await acao(servico)
      } finally {
        // Também depois de um erro: o comentário pode ter saído antes.
        await consultas.invalidateQueries({ queryKey: [RAIZ] })
      }
    },
    [servico, consultas],
  )
}
