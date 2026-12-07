import { RouterProvider } from 'react-router'
import type { Ambiente } from './ambiente'
import { ContextoAmbiente } from './contextoAmbiente'
import type { criarRoteador } from './rotas'

interface Props {
  ambiente: Ambiente
  roteador: ReturnType<typeof criarRoteador>
}

export function App({ ambiente, roteador }: Props) {
  return (
    <ContextoAmbiente value={ambiente}>
      <RouterProvider router={roteador} />
    </ContextoAmbiente>
  )
}
