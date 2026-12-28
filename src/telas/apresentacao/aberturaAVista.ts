import { useEffect, useSyncExternalStore, type RefObject } from 'react'

// O botão amarelo da abertura fica na página, e o Criar conta, no topo do
// app: um conta ao outro por aqui se está à vista. Começa à vista, para o topo
// não piscar em amarelo antes de a página chegar.
let aVista = true
const ouvintes = new Set<() => void>()

function mudar(agora: boolean) {
  if (agora === aVista) return
  aVista = agora
  for (const avisar of ouvintes) avisar()
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar)
  return () => void ouvintes.delete(avisar)
}

/** Acompanha o botão da abertura; o que está atrás do topo não conta. */
export function useVigiarAAbertura(botao: RefObject<Element | null>) {
  useEffect(() => {
    if (!botao.current || !('IntersectionObserver' in window)) return
    const observador = new IntersectionObserver(
      (entradas) => mudar(entradas.at(-1)!.isIntersecting),
      { rootMargin: '-72px 0px 0px' },
    )
    observador.observe(botao.current)
    return () => {
      observador.disconnect()
      mudar(true)
    }
  }, [botao])
}

export const useAberturaAVista = () =>
  useSyncExternalStore(assinar, () => aVista)
