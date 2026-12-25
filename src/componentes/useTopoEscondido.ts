import { useEffect, useState, type RefObject } from 'react'

/** Quanto se rola num sentido antes de o topo sumir ou voltar. */
const FOLGA = 12

/**
 * O topo some ao rolar para baixo e volta ao rolar para cima (DESIGN.md,
 * Navigation). Quem o usa decide em que largura vale. Volta ao trocar de tela.
 */
export function useTopoEscondido(
  topo: RefObject<HTMLElement | null>,
  tela: string,
): boolean {
  const [escondido, setEscondido] = useState(false)
  const [daTela, setDaTela] = useState(tela)
  if (daTela !== tela) {
    setDaTela(tela)
    setEscondido(false)
  }

  useEffect(() => {
    let anterior = window.scrollY
    function aoRolar() {
      const agora = Math.max(0, window.scrollY)
      const altura = topo.current?.offsetHeight ?? 0
      if (agora <= altura) setEscondido(false)
      else if (Math.abs(agora - anterior) < FOLGA) return
      else setEscondido(agora > anterior)
      anterior = agora
    }
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [topo])

  return escondido
}
