import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { RouterProvider } from 'react-router'
import type { Ambiente } from './ambiente'
import {
  ContextoBusca,
  useFontesDaBusca,
  type FontesDaBusca,
} from './componentes/busca/fontes'
import { AvisoDeArmazenamento } from './componentes/AvisoDeArmazenamento'
import { ProvedorDeAvisos } from './componentes/ProvedorDeAvisos'
import { criarClienteDeConsultas } from './consultas'
import { PortaoDaConta } from './conta/ContextoConta'
import type { ServicoDeConta } from './conta/tipos'
import { BancoDoUsuario } from './dados/banco'
import { ContextoBanco, ContextoRegistro } from './dados/contextoBanco'
import { criarRegistro } from './dados/registro'
import { ContextoAmbiente } from './contextoAmbiente'
import type { criarRoteador } from './rotas'

interface Props {
  ambiente: Ambiente
  roteador: ReturnType<typeof criarRoteador>
  /** As fontes da busca; os testes passam as suas, sem a fila de 1 req/s. */
  busca?: FontesDaBusca
  /** O banco do usuário; os testes passam um com nome próprio. */
  banco?: BancoDoUsuario
  /**
   * A conta (Fase 8): sem ela, o app fica só com o navegador, como nos
   * testes e no Dev sem servidor configurado.
   */
  conta?: ServicoDeConta | null
}

export function App({ ambiente, roteador, busca, banco, conta }: Props) {
  // Um cliente por app montado; nos testes, cada render começa do zero.
  const [consultas] = useState(criarClienteDeConsultas)
  const buscaPadrao = useFontesDaBusca()
  // Criado uma vez por app; o nome separa Dev, QA e PRD (decisão 0011).
  const [bancoPadrao] = useState(
    () => banco ?? new BancoDoUsuario(ambiente.bancoUsuario),
  )
  const [registro] = useState(() => criarRegistro(bancoPadrao))

  return (
    <ContextoAmbiente value={ambiente}>
      <ContextoBanco value={bancoPadrao}>
        <ContextoRegistro value={registro}>
          <ContextoBusca value={busca ?? buscaPadrao}>
            <QueryClientProvider client={consultas}>
              <ProvedorDeAvisos>
                <PortaoDaConta servico={conta}>
                  <RouterProvider router={roteador} />
                </PortaoDaConta>
                <AvisoDeArmazenamento />
              </ProvedorDeAvisos>
            </QueryClientProvider>
          </ContextoBusca>
        </ContextoRegistro>
      </ContextoBanco>
    </ContextoAmbiente>
  )
}
