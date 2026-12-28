import type { ReactNode } from 'react'
import { BOTAO_SECUNDARIO } from '../estilos'

/**
 * O botão que repete ou amplia a busca, embaixo dos resultados. Ele some ao
 * ser tocado: quem veio pelo teclado volta ao campo, e o toque não tira o foco
 * de onde está, para o menu não fechar nem o teclado do celular subir.
 */
export function BotaoDaBusca({
  aoTocar,
  className = '',
  children,
}: {
  aoTocar: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onMouseDown={(evento) => evento.preventDefault()}
      onClick={({ currentTarget }) => {
        if (document.activeElement === currentTarget)
          currentTarget
            .closest('[data-busca], dialog, main')
            ?.querySelector<HTMLElement>('input[type="search"]')
            ?.focus()
        aoTocar()
      }}
      className={`${BOTAO_SECUNDARIO} ${className}`}
    >
      {children}
    </button>
  )
}

/** Depois de uma falha, em toda tela que busca (decisão 0098). */
export function TentarDeNovo(props: {
  aoTocar: () => void
  className?: string
}) {
  return <BotaoDaBusca {...props}>Tentar de novo</BotaoDaBusca>
}
