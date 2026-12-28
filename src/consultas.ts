import { onlineManager, QueryClient } from '@tanstack/react-query'

/**
 * O TanStack Query cuida só dos estados de carregando e erro em memória
 * (decisão 0004). As novas tentativas já acontecem em src/api; tentar de novo
 * aqui também multiplicaria as chamadas.
 *
 * Sem internet, a consulta roda do mesmo jeito (decisão 0099): src/api serve o
 * que está salvo ou diz logo que não há. O padrão da biblioteca a deixaria
 * parada, com a tela carregando. Quando a conexão volta, ela tenta de novo.
 */
export function criarClienteDeConsultas(): QueryClient {
  // A biblioteca supõe que o app abriu com internet; sem isto, quem abriu sem
  // ela não teria a volta percebida.
  onlineManager.setOnline(navigator.onLine)
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        networkMode: 'always',
        // Também o que veio vencido, por falta de rede, e não tem prazo aqui.
        refetchOnReconnect: ({ state }) =>
          (state.data as { vencido?: boolean } | null | undefined)?.vencido
            ? 'always'
            : true,
      },
      mutations: { retry: false, networkMode: 'always' },
    },
  })
}
