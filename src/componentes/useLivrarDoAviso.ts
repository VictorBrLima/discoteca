import { useEffect, useRef, type RefObject } from 'react'

/** Folga entre o aviso e o que ele cobriria. */
const FOLGA = 12
/** O diálogo que fecha devolve o foco e a tela lê o que mudou antes disto. */
const ASSENTAR_MS = 200

/** Quanto rolar para a caixa sair de baixo do aviso; 0 se ele não a cobre. */
export function quantoRolar(
  caixa: { top: number; bottom: number },
  aviso: { top: number; bottom: number },
): number {
  const cobre = caixa.top < aviso.bottom && caixa.bottom > aviso.top
  return cobre ? Math.ceil(caixa.bottom - aviso.top + FOLGA) : 0
}

/**
 * No celular, o aviso ocupa a largura toda. Quando ele cai sobre algo marcado
 * com LIVRE_DO_AVISO, a página rola uma vez, por aviso, até os dois ficarem à
 * vista; depois disso, quem rola é a pessoa.
 */
export function useLivrarDoAviso(
  regiao: RefObject<HTMLElement | null>,
  aviso: number | undefined,
): void {
  // Quando o mais novo sai, o anterior volta a ser o último: já teve a vez.
  const tratado = useRef(0)
  useEffect(() => {
    if (aviso === undefined || aviso <= tratado.current) return
    if (!window.matchMedia?.('(max-width: 760px)').matches) return
    let espera = 0
    const livrar = () => {
      tratado.current = aviso
      const avisos = regiao.current?.getBoundingClientRect()
      if (!avisos) return
      for (const marcado of document.querySelectorAll(
        '[data-livre-do-aviso]',
      )) {
        const distancia = quantoRolar(marcado.getBoundingClientRect(), avisos)
        if (distancia === 0) continue
        const calmo = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches
        window.scrollBy({
          top: distancia,
          behavior: calmo ? 'instant' : 'smooth',
        })
        return
      }
    }
    const marcar = () => {
      espera = window.setTimeout(livrar, ASSENTAR_MS)
    }
    // O aviso da escuta salva sai com o diálogo ainda aberto.
    const dialogo = document.querySelector('dialog[open]')
    if (dialogo) dialogo.addEventListener('close', marcar, { once: true })
    else marcar()
    return () => {
      window.clearTimeout(espera)
      dialogo?.removeEventListener('close', marcar)
    }
  }, [regiao, aviso])
}
