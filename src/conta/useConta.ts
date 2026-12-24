// A conta de quem está dentro (Fase 8), para as telas: o PortaoDaConta
// (ContextoConta.tsx) a fornece.

import { createContext, useContext, useSyncExternalStore } from 'react'
import type { EstadoDoSincronizador, Sincronizador } from './sincronizador'
import type { ServicoDeConta, Usuario } from './tipos'

export interface Conta {
  servico: ServicoDeConta
  usuario: Usuario
  sincronizador: Sincronizador
  /**
   * Sai deste navegador e apaga a cópia local. Antes, uma rodada: devolve
   * false, sem sair, se ela falhar e `mesmoSemSincronizar` não vier.
   */
  sair(mesmoSemSincronizar?: boolean): Promise<boolean>
  /** Apaga os dados no servidor e a cópia local, e sai. */
  apagar(): Promise<void>
}

export const ContextoConta = createContext<Conta | null>(null)

/** A conta de quem está dentro; null sem servidor configurado. */
export function useConta(): Conta | null {
  return useContext(ContextoConta)
}

const PARADO: EstadoDoSincronizador = { situacao: 'em-dia' }
const semOuvir = () => () => {}
const parado = () => PARADO

/** O estado da sincronização, que muda a cada rodada. */
export function useSincronizacao(): EstadoDoSincronizador {
  const sincronizador = useConta()?.sincronizador
  return useSyncExternalStore(
    sincronizador?.ouvir ?? semOuvir,
    sincronizador?.lerEstado ?? parado,
  )
}
