// A linha do tempo da jornada (DESIGN.md, Linha do tempo): os discos do modo
// em ordem de lançamento, numa fileira que rola por dentro.

import { useEffect, useRef, useState, type Ref } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { IconeSeta } from '../../componentes/icones'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import type { DiscoDaDiscografia, ItemDaLinha } from '../../dominio/jornada'
import { nomeDoTipo } from './nomesDosTipos'
import { textoDaPosicao } from './textosDaJornada'

const BOTAO =
  'inline-flex size-11 items-center justify-center rounded-md border border-contorno transition-colors hover:border-tinta hover:bg-superficie aria-disabled:cursor-default aria-disabled:border-linha aria-disabled:text-tinta-suave aria-disabled:opacity-50 aria-disabled:hover:bg-transparent'

export function LinhaDoTempo({
  jornada,
  aoPular,
}: {
  jornada: JornadaLida
  /** Leva o foco ao que vem depois: a lista pode ter centenas de links. */
  aoPular: () => void
}) {
  const fileira = useRef<HTMLOListElement>(null)
  const daVez = useRef<HTMLLIElement>(null)
  const [pontas, setPontas] = useState({ inicio: true, fim: true })
  const { linha, modo, proximo } = jornada

  function medir() {
    const el = fileira.current
    if (!el) return
    const inicio = el.scrollLeft <= 1
    const fim = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    setPontas((antes) =>
      antes.inicio === inicio && antes.fim === fim ? antes : { inicio, fim },
    )
  }

  function centralizar() {
    const el = fileira.current
    const item = daVez.current
    el?.scrollTo({
      left: item
        ? item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2
        : el.scrollWidth,
      behavior: 'instant',
    })
    medir()
  }

  // O disco da vez (ou o fim, na jornada completa) fica à vista ao abrir e sempre que ele, o modo ou a
  // largura muda. No celular, a barra do navegador muda só a altura: aí a
  // fileira fica onde o usuário a deixou.
  useEffect(() => {
    centralizar()
    let largura = window.innerWidth
    const aoMudarATela = () => {
      if (window.innerWidth === largura) return
      largura = window.innerWidth
      centralizar()
    }
    window.addEventListener('resize', aoMudarATela)
    return () => window.removeEventListener('resize', aoMudarATela)
  }, [proximo?.id, modo, linha.length])

  const andar = (sentido: 1 | -1) => {
    const el = fileira.current
    el?.scrollBy({ left: sentido * el.clientWidth * 0.8 })
  }

  return (
    <section aria-labelledby="linha-titulo" className="min-w-0">
      <button
        type="button"
        onClick={aoPular}
        className="sr-only rounded-md border border-contorno font-semibold focus:not-sr-only focus:mb-3 focus:px-4 focus:py-2"
      >
        Pular a linha do tempo
      </button>
      <div className="mb-5 flex min-h-11 items-center justify-between gap-4">
        <h2 id="linha-titulo" className="tipo-headline">
          Linha do tempo
        </h2>
        {!(pontas.inicio && pontas.fim) && (
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Discos anteriores"
              aria-disabled={pontas.inicio}
              onClick={() => andar(-1)}
              className={BOTAO}
            >
              <IconeSeta />
            </button>
            <button
              type="button"
              aria-label="Próximos discos"
              aria-disabled={pontas.fim}
              onClick={() => andar(1)}
              className={BOTAO}
            >
              <IconeSeta className="size-5 rotate-180" />
            </button>
          </div>
        )}
      </div>
      <ol
        ref={fileira}
        onScroll={medir}
        className="relative grid auto-cols-[160px] grid-flow-col gap-4 overflow-x-auto overscroll-x-contain scroll-smooth p-1 pb-4 max-[760px]:auto-cols-[132px]"
      >
        {linha.map((item, i) => (
          <Parada
            key={item.disco.id}
            ref={item.estado === 'atual' ? daVez : undefined}
            item={item}
            primeira={i === 0}
            seguinte={linha[i + 1]}
            lugar={textoDaPosicao(jornada)}
          />
        ))}
      </ol>
    </section>
  )
}

/** O que se lê embaixo do título: o tipo, fora os de estúdio, e o estado. */
function legenda(
  { disco, estado }: ItemDaLinha<DiscoDaDiscografia>,
  lugar: string,
): string {
  const textos = {
    ouvido: 'Ouvido',
    atual: lugar,
    abandonado: 'Abandonado',
    falta: null,
    'nao-lancado': 'Ainda não lançado',
  }
  const tipo = disco.tipo === 'estudio' ? null : nomeDoTipo(disco.tipo)
  return [tipo, textos[estado]].filter((t) => t !== null).join(' · ')
}

function Parada({
  ref,
  item,
  primeira,
  seguinte,
  lugar,
}: {
  ref?: Ref<HTMLLIElement>
  item: ItemDaLinha<DiscoDaDiscografia>
  primeira: boolean
  seguinte?: ItemDaLinha<DiscoDaDiscografia>
  lugar: string
}) {
  const { disco, ano, estado, anosAteOProximo } = item
  const ouvido = estado === 'ouvido'
  const atual = estado === 'atual'
  const embaixo = legenda(item, lugar)
  const fio = (aceso: boolean) => (aceso ? 'bg-tinta' : 'bg-sulco-apagado')
  return (
    <li ref={ref} className="flex min-w-0 flex-col">
      <Link
        to={`/album/${disco.id}`}
        aria-current={atual ? 'step' : undefined}
        className={`group flex flex-1 flex-col gap-1 rounded-md border-2 p-2 no-underline transition-colors hover:bg-superficie ${atual ? 'border-sulco-atual bg-superficie' : 'border-transparent'}`}
      >
        <Capa
          titulo={disco.titulo}
          releaseGroup={disco.id}
          className={`mb-1 w-full transition-opacity ${ouvido || atual ? '' : 'opacity-50 group-hover:opacity-100 group-focus-visible:opacity-100'}`}
        />
        <span className="line-clamp-3 text-[15px] leading-tight font-semibold break-words">
          {disco.titulo}
        </span>{' '}
        {embaixo && (
          <span className="text-sm text-tinta-suave tabular-nums">
            {embaixo}
          </span>
        )}
      </Link>{' '}
      <div className="relative mt-2 h-12 flex-none">
        {!primeira && (
          <span
            aria-hidden="true"
            className={`absolute top-[11px] right-1/2 -left-2 h-0.5 ${fio(ouvido || atual)}`}
          />
        )}
        {seguinte && (
          <span
            aria-hidden="true"
            className={`absolute top-[11px] -right-2 left-1/2 h-0.5 ${fio(seguinte.estado === 'ouvido' || seguinte.estado === 'atual')}`}
          />
        )}
        <span
          aria-hidden="true"
          className={`absolute top-3 left-1/2 -translate-1/2 rounded-full ${
            atual
              ? 'size-5 border-4 border-fundo bg-sulco-atual'
              : ouvido
                ? 'size-3 bg-tinta'
                : 'size-3 border-2 border-sulco-apagado bg-fundo'
          }`}
        />
        <span
          className={`absolute inset-x-0 top-7 text-center text-sm font-semibold tabular-nums ${ouvido || atual ? 'text-tinta' : 'text-tinta-suave'}`}
        >
          {ano ?? 'Sem data'}
        </span>{' '}
        {anosAteOProximo !== null && (
          <span className="absolute top-3 left-[calc(100%+0.5rem)] z-10 -translate-1/2 bg-fundo px-1.5 text-xs whitespace-nowrap text-tinta-suave tabular-nums">
            +{anosAteOProximo} anos
            <span className="sr-only"> até o próximo disco</span>
          </span>
        )}
      </div>
    </li>
  )
}
