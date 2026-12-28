// As jornadas para todos, com ou sem conta, e as denúncias delas (decisão 0110).

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { ServicoDeJornadas } from '../../conta/jornadas'
import { useConta } from '../../conta/useConta'
import { useVisitante } from '../../conta/useVisitante'
import { RAIZ } from '../comunidade/useConversa'

/** Também de quem está sem conta; undefined sem servidor. */
export function useServicoDeJornadas(): ServicoDeJornadas | undefined {
  const conta = useConta()
  const visitante = useVisitante()
  return (conta ?? visitante)?.servico.jornadas
}

function useConsulta<T>(
  chave: readonly unknown[],
  ler: (s: ServicoDeJornadas) => Promise<T>,
  ativa = true,
) {
  const servico = useServicoDeJornadas()
  const eu = useConta()?.usuario.id ?? null
  return useQuery({
    // Dentro da Comunidade: bloquear alguém também tira as jornadas.
    queryKey: [RAIZ, 'jornadas', eu, ...chave],
    queryFn: () => ler(servico!),
    enabled: servico !== undefined && ativa,
    staleTime: 60_000,
  })
}

export const useJornadasDoArtista = (artistaId: string) =>
  useConsulta(['artista', artistaId], (s) => s.doArtista(artistaId))

/** O texto já passou por `normalizar`; com uma letra só, não procura. */
export const useBuscaDeJornadas = (texto: string) =>
  useConsulta(['busca', texto], (s) => s.buscar(texto), texto.length >= 2)

/** Só a pessoa dona lê. */
export const useJornadasDenunciadas = (ativa = true) =>
  useConsulta(['denunciadas'], (s) => s.denunciadas(), ativa)

/** Uma ação e, depois dela, a comunidade de novo. */
export function useAcaoNasJornadas() {
  const servico = useServicoDeJornadas()
  const consultas = useQueryClient()
  return useCallback(
    async (acao: (s: ServicoDeJornadas) => Promise<void>) => {
      if (!servico) return
      try {
        await acao(servico)
      } finally {
        await consultas.invalidateQueries({ queryKey: [RAIZ] })
      }
    },
    [servico, consultas],
  )
}
