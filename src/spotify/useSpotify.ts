// O Spotify das telas (Fase 10): o provedor fica em ContextoSpotify.tsx.

import { createContext, useContext } from 'react'
import type { ApiDoSpotify } from './api'

export interface Spotify {
  /** O app tem Client ID: a conexão é possível. */
  disponivel: boolean
  conectado: boolean
  api: ApiDoSpotify | null
  conectar(): Promise<void>
  /** Esquece os tokens deste navegador; nada muda no Spotify. */
  desconectar(): void
  /** Muda a cada conta da Discoteca e a cada conexão: entra nas chaves das consultas. */
  sessao: string
  /** false depois de sair da conta: uma rodada em curso para de gravar. */
  ativo(): boolean
}

const SEM_SPOTIFY: Spotify = {
  disponivel: false,
  conectado: false,
  api: null,
  conectar: async () => undefined,
  desconectar: () => undefined,
  sessao: '',
  ativo: () => false,
}

export const ContextoDoSpotify = createContext<Spotify>(SEM_SPOTIFY)

export function useSpotify(): Spotify {
  return useContext(ContextoDoSpotify)
}
