import { createContext, useContext } from 'react'
import type { BancoDoUsuario } from './banco'

export const ContextoBanco = createContext<BancoDoUsuario | null>(null)

/** O banco do usuário do ambiente; os testes passam o seu pelo <App banco>. */
export function useBanco(): BancoDoUsuario {
  const banco = useContext(ContextoBanco)
  if (!banco) throw new Error('useBanco precisa estar dentro de <App>.')
  return banco
}
