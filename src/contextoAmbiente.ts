import { createContext, useContext } from 'react'
import type { Ambiente } from './ambiente'

export const ContextoAmbiente = createContext<Ambiente | null>(null)

/** O ambiente em que o app está rodando (Dev, QA ou PRD). */
export function useAmbiente(): Ambiente {
  const ambiente = useContext(ContextoAmbiente)
  if (!ambiente) {
    throw new Error('useAmbiente precisa estar dentro de <App>.')
  }
  return ambiente
}
