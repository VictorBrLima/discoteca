// As faixas do app instalável (Fase 7, decisão 0036), no topo de toda tela:
// sem internet, o que já foi carregado continua aqui; com uma versão nova à
// espera, um botão troca para ela.

import { useConectado } from '../pwa/conexao'
import { atualizarApp, useApp } from '../pwa/registrar'
import { IconeBaixar, IconeSemRede } from './icones'

export function FaixasDoApp() {
  const conectado = useConectado()
  const { versaoNova } = useApp()
  return (
    <>
      <div aria-live="polite">
        {!conectado && (
          // Cinza e numa linha só, até em 320px (decisão 0100).
          <div className="border-b border-linha bg-superficie-elevada">
            <p className="conteudo flex items-center gap-2 py-2 tipo-pequeno whitespace-nowrap max-[360px]:text-[13px]">
              <IconeSemRede className="size-5 text-tinta-suave" />
              Sem internet: conecte-se para usar tudo
            </p>
          </div>
        )}
        {versaoNova && (
          <div className="border-b border-linha bg-superficie">
            <div className="conteudo flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
              <p className="flex items-center gap-3 tipo-pequeno">
                <IconeBaixar className="size-5 text-tinta-suave" />
                Há uma versão nova da Discoteca.
              </p>
              <button
                type="button"
                onClick={() => void atualizarApp()}
                className="inline-flex min-h-11 items-center rounded-md px-2 tipo-rotulo underline decoration-destaque underline-offset-4 hover:text-destaque"
              >
                Atualizar agora
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
