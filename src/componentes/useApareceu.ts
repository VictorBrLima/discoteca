import { useEffect, useState } from 'react'

/**
 * Se o elemento já chegou à tela alguma vez, e a ref que ele recebe. Sem o
 * IntersectionObserver, vale como à vista.
 */
export function useApareceu() {
  const [elemento, aoMontar] = useState<HTMLElement | null>(null)
  const [apareceu, setApareceu] = useState(
    () => !('IntersectionObserver' in window),
  )
  useEffect(() => {
    if (apareceu || !elemento) return
    const observador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) setApareceu(true)
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [apareceu, elemento])
  return [apareceu, aoMontar] as const
}
