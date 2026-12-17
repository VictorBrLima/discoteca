import { createContext, useContext } from 'react'
import type { BancoDoUsuario } from './banco'
import type { Registro } from './registro'

export const ContextoBanco = createContext<BancoDoUsuario | null>(null)

/** O banco do usuário do ambiente; os testes passam o seu pelo <App banco>. */
export function useBanco(): BancoDoUsuario {
  const banco = useContext(ContextoBanco)
  if (!banco) throw new Error('useBanco precisa estar dentro de <App>.')
  return banco
}

export const ContextoRegistro = createContext<Registro | null>(null)

/**
 * As operações que gravam no banco do app. Um registro só por app, para o
 * pedido de armazenamento persistente sair uma vez.
 */
export function useRegistro(): Registro {
  const registro = useContext(ContextoRegistro)
  if (!registro) throw new Error('useRegistro precisa estar dentro de <App>.')
  return registro
}
