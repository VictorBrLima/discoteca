import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IconeSeta } from './icones'

/** O espaço entre os itens, em px: o mesmo do gap-6 do trilho. */
const ESPACO = 24

/**
 * Um carrossel horizontal (DESIGN.md, Início): os itens (cada um um <li>,
 * com a largura que quem usa escolhe) ficam numa linha que encaixa em cada
 * um, sem barra de rolagem. Setas de 44px passam um item; cada uma só
 * aparece quando há para onde passar. A seta fica na altura do meio do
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
  const trilho = useRef<HTMLUListElement>(null)
  const [estado, setEstado] = useState({
    inicio: true,
    fim: true,
    topo: 0,
  })

  useEffect(() => {
    const elemento = trilho.current
    if (!elemento) return
    const medir = () => {
      const ancora = elemento.querySelector<HTMLElement>(
        'li:first-child [data-ancora-da-seta]',
      )
      const topo = ancora
        ? ancora.getBoundingClientRect().top -
          elemento.getBoundingClientRect().top +
          ancora.offsetHeight / 2
        : elemento.offsetHeight / 2
      setEstado({
        inicio: elemento.scrollLeft <= 1,
        fim:
          elemento.scrollLeft + elemento.clientWidth >=
          elemento.scrollWidth - 1,
        topo,
      })
    }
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
  }, [children])

  /** Passa um item para o lado; sem animação para quem pede menos movimento. */
  function passar(sentido: 1 | -1) {
    const elemento = trilho.current
    const item = elemento?.querySelector('li')
    if (!elemento || !item) return
    const semMovimento = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
    elemento.scrollBy?.({
      left: sentido * (item.getBoundingClientRect().width + ESPACO),
      behavior: semMovimento ? 'auto' : 'smooth',
    })
  }

  return (
    <div className="relative">
      <ul
        ref={trilho}
        className="flex snap-x snap-mandatory items-start gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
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
    </div>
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
      className={`absolute inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-contorno bg-superficie-elevada text-tinta shadow-menu transition-colors hover:border-tinta ${className}`}
    >
      <IconeSeta className={`size-5 ${iconeClassName}`} />
    </button>
  )
}
