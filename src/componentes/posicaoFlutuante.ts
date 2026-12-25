import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type RefObject,
} from 'react'

/** Folga entre o painel e o gatilho, e entre o painel e a borda da janela. */
const FOLGA = 4
const MARGEM = 8

/** A navegação principal, que no celular é uma barra no pé da janela. */
export const ID_DA_BARRA = 'navegacao-principal'

/** Até onde um painel pode ir: a janela, menos a barra do celular. */
function alturaLivre(): number {
  const barra = document.getElementById(ID_DA_BARRA)
  return barra && getComputedStyle(barra).position === 'fixed'
    ? barra.getBoundingClientRect().top
    : window.innerHeight
}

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
            altura: alturaLivre(),
          },
        ),
      )
    }
    medir()
    // Captura: a rolagem da tabela também move o gatilho.
    window.addEventListener('scroll', medir, true)
    window.addEventListener('resize', medir)
    // O painel que abriu para cima e cresceu cobriria o gatilho.
    const tamanho =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    if (painel.current) tamanho?.observe(painel.current)
    return () => {
      tamanho?.disconnect()
      window.removeEventListener('scroll', medir, true)
      window.removeEventListener('resize', medir)
      setPosicao(undefined)
    }
  }, [gatilho, painel, aberto])
  // Antes da medida, sem coordenadas: o efeito de layout mede antes da
  // pintura. Sem visibility: hidden, que impediria o foco no painel.
  return posicao ? { position: 'fixed', ...posicao } : { position: 'fixed' }
}

/**
 * Um painel que abre por um botão e fecha pelo mesmo botão, clicando fora ou
 * quando o foco sai dele. Quem o usa trata as teclas e o foco ao abrir.
 */
export function usePainelFlutuante() {
  const [aberto, setAberto] = useState(false)
  const embrulho = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const posicao = usePosicaoFlutuante(botao, painel, aberto)

  // Clicar fora fecha, sem mexer no foco.
  useEffect(() => {
    if (!aberto) return
    const fora = (evento: PointerEvent) => {
      if (!embrulho.current?.contains(evento.target as Node)) setAberto(false)
    }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  return {
    aberto,
    embrulho,
    botao,
    painel,
    posicao,
    alternar: () => setAberto((a) => !a),
    /** Fecha e devolve o foco ao botão. */
    fechar() {
      setAberto(false)
      botao.current?.focus()
    },
    // O Tab para fora do painel e do botão o fecha. Sem destino (o clique num
    // botão no Safari, a troca de janela), fica como está: o clique fora e o
    // próprio botão já fecham, e fechar aqui faria o botão reabrir.
    sairDoFoco(evento: FocusEvent) {
      const destino = evento.relatedTarget as Node | null
      if (destino && !embrulho.current?.contains(destino)) setAberto(false)
    },
  }
}
