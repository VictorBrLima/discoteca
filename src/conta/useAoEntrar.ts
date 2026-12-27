// Depois do login, a tela conclui o que a pessoa tocou sem conta (decisão
// 0070). O Layout entrega a intenção; o componente que pediu a conta a conclui.

import { createContext, useContext, useEffect, useEffectEvent } from 'react'
import type { Intencao } from './intencao'

export interface IntencaoPendente {
  intencao: Intencao
  /** Já concluída: dois botões iguais na tela não a repetem. */
  feita: boolean
}

export const ContextoDaIntencao = createContext<IntencaoPendente | null>(null)

/**
 * Conclui a intenção deste tipo quando a conta chega, com os registros dela já
 * lidos. `fazer` devolve false se ela é de outro item da tela.
 */
export function useAoEntrar<T extends Intencao['tipo']>(
  tipo: T,
  fazer: (intencao: Extract<Intencao, { tipo: T }>) => false | void,
): void {
  const pendente = useContext(ContextoDaIntencao)
  const concluir = useEffectEvent((vez: IntencaoPendente) => {
    if (vez.feita || vez.intencao.tipo !== tipo) return
    const intencao = vez.intencao as Extract<Intencao, { tipo: T }>
    if (fazer(intencao) !== false) vez.feita = true
  })
  useEffect(() => {
    if (pendente) concluir(pendente)
  }, [pendente])
}
