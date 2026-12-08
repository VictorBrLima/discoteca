import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { RouterProvider } from 'react-router'
import type { Ambiente } from './ambiente'
import { criarClienteDeConsultas } from './consultas'
import { ContextoAmbiente } from './contextoAmbiente'
import type { criarRoteador } from './rotas'

interface Props {
  ambiente: Ambiente
  roteador: ReturnType<typeof criarRoteador>
}

export function App({ ambiente, roteador }: Props) {
  // Um cliente por app montado; nos testes, cada render começa do zero.
  const [consultas] = useState(criarClienteDeConsultas)

  return (
    <ContextoAmbiente value={ambiente}>
      <QueryClientProvider client={consultas}>
        <RouterProvider router={roteador} />
      </QueryClientProvider>
    </ContextoAmbiente>
  )
}
