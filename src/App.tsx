import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { RouterProvider } from 'react-router'
import type { Ambiente } from './ambiente'
import {
  ContextoBusca,
  useFontesDaBusca,
  type FontesDaBusca,
} from './componentes/busca/fontes'
import { criarClienteDeConsultas } from './consultas'
import { ContextoAmbiente } from './contextoAmbiente'
import type { criarRoteador } from './rotas'

interface Props {
  ambiente: Ambiente
  roteador: ReturnType<typeof criarRoteador>
  /** As fontes da busca; os testes passam as suas, sem a fila de 1 req/s. */
  busca?: FontesDaBusca
}

export function App({ ambiente, roteador, busca }: Props) {
  // Um cliente por app montado; nos testes, cada render começa do zero.
  const [consultas] = useState(criarClienteDeConsultas)
  const buscaPadrao = useFontesDaBusca()

  return (
    <ContextoAmbiente value={ambiente}>
      <ContextoBusca value={busca ?? buscaPadrao}>
        <QueryClientProvider client={consultas}>
          <RouterProvider router={roteador} />
        </QueryClientProvider>
      </ContextoBusca>
    </ContextoAmbiente>
  )
}
