import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { IconeSeta } from '../componentes/icones'
import { OuvirNoSpotify } from '../componentes/OuvirNoSpotify'
import type { JornadaLida } from '../dados/consultasDaJornada'
import { anoDe } from '../dominio/datas'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import { textoDaPosicao } from './artista/textosDaJornada'

export interface JornadaEmAndamento extends JornadaLida {
  proximo: DiscoDaDiscografia
}

/** O espaço entre os cards, em px: o mesmo do gap do trilho. */
const ESPACO = 24

/**
 * O próximo disco de cada jornada em andamento (história 80; DESIGN.md, Card
 * de jornada do Início), a mexida por último primeiro, num carrossel: dois
 * cards e meio à vista (no celular, um e um pedaço), com setas para passar.
 */
export function ContinueSuaJornada({
  jornadas,
}: {
  jornadas: readonly JornadaEmAndamento[]
}) {
  const trilho = useRef<HTMLUListElement>(null)
  const [pontas, setPontas] = useState({ inicio: true, fim: true })

  // As setas só aparecem quando há para onde passar.
  useEffect(() => {
    const elemento = trilho.current
    if (!elemento) return
    const medir = () =>
      setPontas({
        inicio: elemento.scrollLeft <= 1,
        fim:
          elemento.scrollLeft + elemento.clientWidth >=
          elemento.scrollWidth - 1,
      })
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
  }, [jornadas.length])

  /** Passa um card para o lado; sem animação para quem pede menos movimento. */
  function passar(sentido: 1 | -1) {
    const elemento = trilho.current
    const card = elemento?.querySelector('li')
    if (!elemento || !card) return
    const semMovimento = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
    elemento.scrollBy?.({
      left: sentido * (card.getBoundingClientRect().width + ESPACO),
      behavior: semMovimento ? 'auto' : 'smooth',
    })
  }

  return (
    <section aria-labelledby="inicio-titulo" className="@container">
      <h1
        id="inicio-titulo"
        tabIndex={-1}
        className="tipo-display-compacto outline-none"
      >
        Continue sua jornada
      </h1>
      <p className="mt-4 mb-8 text-tinta-suave">
        O próximo disco de cada artista, na ordem de lançamento.
      </p>
      <div className="relative">
        <ul
          ref={trilho}
          className="flex snap-x snap-mandatory items-start gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {jornadas.map((jornada) => (
            <CardDaJornada key={jornada.artistaId} jornada={jornada} />
          ))}
        </ul>
        {!pontas.inicio && (
          <SetaDoCarrossel
            nome="Jornadas anteriores"
            aoTocar={() => passar(-1)}
            className="left-2"
            iconeClassName=""
          />
        )}
        {!pontas.fim && (
          <SetaDoCarrossel
            nome="Próximas jornadas"
            aoTocar={() => passar(1)}
            className="right-2"
            iconeClassName="rotate-180"
          />
        )}
      </div>
    </section>
  )
}

function SetaDoCarrossel({
  nome,
  aoTocar,
  className,
  iconeClassName,
}: {
  nome: string
  aoTocar: () => void
  className: string
  iconeClassName: string
}) {
  return (
    // Na altura do meio da capa: aba (44px), borda e respiro (19px) e meia
    // capa (48px). Assim a seta não cobre o botão do Spotify.
    <button
      type="button"
      aria-label={nome}
      title={nome}
      onClick={aoTocar}
      className={`absolute top-[111px] inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-contorno bg-superficie-elevada text-tinta shadow-menu transition-colors hover:border-tinta ${className}`}
    >
      <IconeSeta className={`size-5 ${iconeClassName}`} />
    </button>
  )
}

function CardDaJornada({ jornada }: { jornada: JornadaEmAndamento }) {
  const { artistaId, nome, proximo } = jornada
  const ano = anoDe(proximo.data)
  return (
    <li className="flex w-[calc((100%-3rem)/2.5)] flex-none snap-start flex-col @max-[36rem]:w-[calc((100%-1.5rem)/1.2)]">
      <Link
        to={`/artista/${artistaId}`}
        className="inline-flex min-h-11 max-w-[calc(100%-1.5rem)] items-center gap-1 self-start rounded-t-md bg-cobalto pr-2.5 pl-3.5 text-[15px] font-semibold text-papel no-underline transition-colors hover:bg-cobalto-fundo hover:underline"
      >
        <span className="truncate">{nome}</span>
        <IconeSeta className="size-4 rotate-180" />
      </Link>
      <div className="grid flex-1 grid-cols-[96px_minmax(0,1fr)] content-start gap-4 rounded-md rounded-tl-none border border-t-[3px] border-linha border-t-cobalto bg-superficie p-4 max-[760px]:grid-cols-[88px_minmax(0,1fr)] max-[760px]:gap-x-3.5 max-[760px]:gap-y-4 max-[760px]:p-4">
        {/* O título ao lado já leva ao disco: a capa fica fora do Tab. */}
        <Link
          to={`/album/${proximo.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="row-span-2 self-start max-[760px]:row-span-1"
        >
          <Capa
            key={proximo.id}
            titulo={proximo.titulo}
            releaseGroup={proximo.id}
            className="w-full"
          />
        </Link>
        <div className="min-w-0 max-[760px]:self-center">
          <h2 className="tipo-headline break-words">
            <Link
              to={`/album/${proximo.id}`}
              className="no-underline hover:underline"
            >
              {proximo.titulo}
            </Link>
          </h2>
          <p className="mt-2 text-sm text-tinta-suave tabular-nums">
            {[ano, textoDaPosicao(jornada)]
              .filter((parte) => parte !== null)
              .join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-[760px]:col-span-full">
          <OuvirNoSpotify disco={proximo} />
        </div>
      </div>
    </li>
  )
}
