// Quem está sem conta lê o catálogo; guardar qualquer coisa pede a conta
// (decisão 0060). O PortaoDaConta fornece o pedido, que abre o Entrar.

import { createContext, useCallback, useContext } from 'react'
import type { ServicoDeConta } from './tipos'

export interface Visitante {
  servico: ServicoDeConta
  /**
   * Abre o Entrar por cima da tela. `para` completa "Crie a conta para…";
   * sem ele, é só entrar.
   */
  pedirConta(para?: string): void
}

export const ContextoVisitante = createContext<Visitante | null>(null)

/** null com alguém dentro, ou sem servidor configurado. */
export function useVisitante(): Visitante | null {
  return useContext(ContextoVisitante)
}

/**
 * Antes de guardar: devolve true, e abre o Entrar, se falta a conta.
 * `if (exigirConta('guardar sua nota')) return`
 */
export function useExigirConta(): (para: string) => boolean {
  const visitante = useVisitante()
  return useCallback(
    (para) => {
      visitante?.pedirConta(para)
      return visitante !== null
    },
    [visitante],
  )
}
