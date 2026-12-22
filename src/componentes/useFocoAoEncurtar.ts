import { useEffect, useRef, type RefObject } from 'react'

/**
 * Excluir pelo diálogo tira da tela o Editar que o abriu: o foco vai ao
 * título da lista. O diálogo pode fechar antes ou depois de ela encurtar.
 */
export function useFocoAoEncurtar(
  titulo: RefObject<HTMLElement | null>,
  total: number,
  dialogoAberto: boolean,
) {
  const quantas = useRef(total)
  const sumiu = useRef(false)
  useEffect(() => {
    if (total < quantas.current) sumiu.current = true
    quantas.current = total
    if (!sumiu.current || dialogoAberto) return
    sumiu.current = false
    if (document.activeElement === document.body)
      titulo.current?.focus({ preventScroll: true })
  }, [titulo, total, dialogoAberto])
}
