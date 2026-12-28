import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DependencyList,
  type ReactNode,
} from 'react'
import { IconeSeta } from './icones'

/**
 * O carrossel horizontal (DESIGN.md, Carrossel): os itens (cada um um <li>,
 * com a largura que quem usa escolhe) ficam numa linha que encaixa em cada
 * um, sem barra de rolagem. No computador, setas de 44px passam um item; cada
 * uma só aparece quando há para onde passar. A seta fica na altura do meio do
 * elemento marcado com `data-ancora-da-seta` no primeiro item (a capa).
 */
export function Carrossel({
  anterior,
  proximo,
  children,
}: {
  /** O nome acessível das setas: "Jornadas anteriores", "Próximas jornadas". */
  anterior: string
  proximo: string
  children: ReactNode
}) {
  const { trilho, estado, passar } = useTrilho<HTMLUListElement>([children])
  return (
    <div className="relative">
      <ul
        ref={trilho}
        className="flex snap-x snap-mandatory items-start gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <SetasDoTrilho
        estado={estado}
        passar={passar}
        anterior={anterior}
        proximo={proximo}
      />
    </div>
  )
}

export interface EstadoDoTrilho {
  inicio: boolean
  fim: boolean
  /** Onde fica o meio das setas, em px a partir do topo do trilho. */
  topo: number
}

/**
 * Mede um trilho que rola na horizontal: se está no começo ou no fim e onde
 * ficam as setas. `passar` anda um item. Quem tem a própria lógica de
 * rolagem (centralizar o disco da vez) chama `medir` depois dela.
 */
export function useTrilho<T extends HTMLElement>(dependencias: DependencyList) {
  const trilho = useRef<T>(null)
  const [estado, setEstado] = useState<EstadoDoTrilho>({
    inicio: true,
    fim: true,
    topo: 0,
  })

  const medir = useCallback(() => {
    const elemento = trilho.current
    if (!elemento) return
    const ancora = elemento.querySelector<HTMLElement>(
      'li:first-child [data-ancora-da-seta]',
    )
    const topo = Math.round(
      ancora
        ? ancora.getBoundingClientRect().top -
            elemento.getBoundingClientRect().top +
            ancora.offsetHeight / 2
        : elemento.offsetHeight / 2,
    )
    const inicio = elemento.scrollLeft <= 1
    const fim =
      elemento.scrollLeft + elemento.clientWidth >= elemento.scrollWidth - 1
    setEstado((antes) =>
      antes.inicio === inicio && antes.fim === fim && antes.topo === topo
        ? antes
        : { inicio, fim, topo },
    )
  }, [])

  useEffect(() => {
    const elemento = trilho.current
    if (!elemento) return
    medir()
    elemento.addEventListener('scroll', medir, { passive: true })
    const observador =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(medir)
    observador?.observe(elemento)
    return () => {
      elemento.removeEventListener('scroll', medir)
      observador?.disconnect()
    }
  }, dependencias)

  /** Passa um item para o lado; sem animação para quem pede menos movimento. */
  const passar = (sentido: 1 | -1) => {
    const elemento = trilho.current
    const item = elemento?.querySelector('li')
    if (!elemento || !item) return
    const espaco = parseFloat(getComputedStyle(elemento).columnGap) || 0
    const semMovimento = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
    elemento.scrollBy?.({
      left: sentido * (item.getBoundingClientRect().width + espaco),
      behavior: semMovimento ? 'auto' : 'smooth',
    })
  }

  return { trilho, estado, medir, passar }
}

/**
 * As setas sobre as bordas do trilho; o pai precisa ser `relative`. No celular
 * elas não aparecem: o dedo desliza a fileira (decisão 0097).
 */
export function SetasDoTrilho({
  estado,
  passar,
  anterior,
  proximo,
}: {
  estado: EstadoDoTrilho
  passar: (sentido: 1 | -1) => void
  anterior: string
  proximo: string
}) {
  return (
    <>
      {!estado.inicio && (
        <Seta
          nome={anterior}
          topo={estado.topo}
          aoTocar={() => passar(-1)}
          className="left-2"
        />
      )}
      {!estado.fim && (
        <Seta
          nome={proximo}
          topo={estado.topo}
          aoTocar={() => passar(1)}
          className="right-2"
          iconeClassName="rotate-180"
        />
      )}
    </>
  )
}

function Seta({
  nome,
  topo,
  aoTocar,
  className,
  iconeClassName = '',
}: {
  nome: string
  topo: number
  aoTocar: () => void
  className: string
  iconeClassName?: string
}) {
  return (
    <button
      type="button"
      aria-label={nome}
      title={nome}
      onClick={aoTocar}
      style={{ top: topo }}
      className={`absolute z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-contorno bg-superficie-elevada text-tinta shadow-menu transition-colors hover:border-tinta max-[760px]:hidden ${className}`}
    >
      <IconeSeta className={`size-5 ${iconeClassName}`} />
    </button>
  )
}
