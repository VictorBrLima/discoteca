import { useEffect, useRef, type RefObject } from 'react'

/** Fechado o campo, o foco volta ao botão que o abriu, e não some da página. */
export function useFocoAoFechar(
  aberto: boolean,
): RefObject<HTMLButtonElement | null> {
  const botao = useRef<HTMLButtonElement>(null)
  const jaAbriu = useRef(false)

  useEffect(() => {
    if (aberto) jaAbriu.current = true
    else if (jaAbriu.current) botao.current?.focus()
  }, [aberto])

  return botao
}
