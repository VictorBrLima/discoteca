import { QueryClient } from '@tanstack/react-query'

/**
 * O TanStack Query cuida só dos estados de carregando e erro em memória
 * (decisão 0004). As novas tentativas já acontecem em src/api; tentar de novo
 * aqui também multiplicaria as chamadas.
 */
export function criarClienteDeConsultas(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}
