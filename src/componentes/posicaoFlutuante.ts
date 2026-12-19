import {
  useLayoutEffect,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'

/** Folga entre o painel e o gatilho, e entre o painel e a borda da janela. */
const FOLGA = 4
const MARGEM = 8

interface Caixa {
  top: number
  bottom: number
  left: number
}
interface Tamanho {
  largura: number
  altura: number
}

/**
 * Onde abrir um painel flutuante (menu, painel de nota) junto do gatilho:
 * embaixo, alinhado à esquerda; em cima quando falta espaço embaixo e sobra
 * em cima; sempre dentro da janela na horizontal.
 */
export function posicionar(
  gatilho: Caixa,
  painel: Tamanho,
  janela: Tamanho,
): { top: number; left: number } {
  const abaixo = gatilho.bottom + FOLGA
  const acima = gatilho.top - FOLGA - painel.altura
  const cabeAbaixo = abaixo + painel.altura <= janela.altura - MARGEM
  const top = !cabeAbaixo && acima >= MARGEM ? acima : abaixo
  const left = Math.max(
    MARGEM,
    Math.min(gatilho.left, janela.largura - MARGEM - painel.largura),
  )
  return { top, left }
}

/**
 * Posição fixa do painel, medida do gatilho: o painel escapa do corte de um
 * contêiner com rolagem (a tabela da Discografia rola na horizontal, e
 * `overflow-x: auto` também corta na vertical). Acompanha a rolagem e o
 * redimensionamento enquanto está aberto.
 */
export function usePosicaoFlutuante(
  gatilho: RefObject<HTMLElement | null>,
  painel: RefObject<HTMLElement | null>,
  aberto: boolean,
): CSSProperties {
  const [posicao, setPosicao] = useState<{ top: number; left: number }>()
  useLayoutEffect(() => {
    if (!aberto) return
    function medir() {
      if (!gatilho.current || !painel.current) return
      setPosicao(
        posicionar(
          gatilho.current.getBoundingClientRect(),
          {
            largura: painel.current.offsetWidth,
            altura: painel.current.offsetHeight,
          },
          {
            largura: document.documentElement.clientWidth,
            altura: window.innerHeight,
          },
        ),
      )
    }
    medir()
    // Captura: a rolagem da tabela também move o gatilho.
    window.addEventListener('scroll', medir, true)
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('scroll', medir, true)
      window.removeEventListener('resize', medir)
      setPosicao(undefined)
    }
  }, [gatilho, painel, aberto])
  // Antes da medida, sem coordenadas: o efeito de layout mede antes da
  // pintura. Sem visibility: hidden, que impediria o foco no painel.
  return posicao ? { position: 'fixed', ...posicao } : { position: 'fixed' }
}
