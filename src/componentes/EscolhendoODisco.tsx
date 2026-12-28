import { useEffect, useState } from 'react'
import type { PedidoDePacote } from '../api/catalogo'
import { usePrimeiraVisita } from './usePrimeiraVisita'

/** Depois do texto que diz o que está chegando, uma de cada vez. */
const FRASES = [
  'Folheando as capas…',
  'Escolhendo o disco certo…',
  'Tirando o LP da capa…',
  'Soprando a poeira…',
  'Procurando o lado A…',
]
const TROCA = 2400

/** No lugar das frases, para quem chega antes de todo mundo (0079). */
const NA_PRIMEIRA_VISITA = {
  artista: [
    'Você é a primeira pessoa a abrir este artista na Discoteca.',
    'Estamos reunindo os discos. Pode levar alguns segundos.',
  ],
  album: [
    'Você é a primeira pessoa a abrir este disco na Discoteca.',
    'Estamos reunindo as informações. Pode levar alguns segundos.',
  ],
} as const

/**
 * A espera (DESIGN.md, Carregamento): um LP sai de uma capa, gira e entra na
 * outra. Só aparece depois de meio segundo, para não piscar no que chega
 * rápido. Para leitores de tela, só o primeiro texto, uma vez.
 */
export function EscolhendoODisco({
  texto,
  pedido,
  className = '',
}: {
  /** O que está chegando: "Carregando as faixas…". */
  texto: string
  /** O artista ou o disco que se espera: diz se é a primeira visita. */
  pedido?: PedidoDePacote
  className?: string
}) {
  const [vez, setVez] = useState(0)
  useEffect(() => {
    const relogio = setInterval(() => setVez((v) => v + 1), TROCA)
    return () => clearInterval(relogio)
  }, [])
  const primeira = usePrimeiraVisita(pedido)
  const aviso = primeira && pedido ? NA_PRIMEIRA_VISITA[pedido.tipo] : null
  const visivel = vez === 0 ? texto : FRASES[(vez - 1) % FRASES.length]

  return (
    <div
      className={`grid justify-items-center gap-4 motion-safe:animate-chegada ${className}`}
    >
      <p role="status" className="sr-only">
        {aviso?.join(' ') ?? texto}
      </p>
      <svg
        viewBox="0 0 232 76"
        aria-hidden="true"
        focusable="false"
        className="w-[232px] max-w-full overflow-visible"
      >
        <g className="lp-viaja">
          <g className="lp-gira">
            <circle r="31" className="fill-vinil stroke-contorno" />
            <g className="fill-none stroke-contorno/70" strokeWidth="0.8">
              <circle r="27" />
              <circle r="23.5" />
              <circle r="20" />
              <circle r="16.5" />
            </g>
            {/* O brilho e a marca do selo mostram que o disco gira. */}
            <path
              d="M-25 -10A27 27 0 0 1 -10 -25M25 10A27 27 0 0 1 10 25"
              className="fill-none stroke-papel/60"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle r="11.5" className="fill-mostarda" />
            <path
              d="M-6 -4.5H6"
              className="stroke-vinil"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle r="1.9" className="fill-vinil" />
          </g>
        </g>
        {/* As capas, com os sulcos do logotipo, passam na frente do LP. */}
        <CapaDaEspera x={2} fundo="fill-cobalto" traco="stroke-papel" />
        <CapaDaEspera x={158} fundo="fill-papel" traco="stroke-vinil" />
      </svg>
      {aviso ? (
        <div
          aria-hidden="true"
          className="max-w-[34ch] text-center text-sm text-balance text-tinta-suave motion-safe:animate-aviso"
        >
          <p className="font-semibold text-tinta">{aviso[0]}</p>
          <p className="mt-1">{aviso[1]}</p>
        </div>
      ) : (
        <p
          key={vez}
          aria-hidden="true"
          className="text-center text-sm font-semibold text-tinta-suave motion-safe:animate-aviso"
        >
          {visivel}
        </p>
      )}
    </div>
  )
}

function CapaDaEspera({
  x,
  fundo,
  traco,
}: {
  x: number
  fundo: string
  traco: string
}) {
  return (
    <g transform={`translate(${x} 2)`}>
      <rect
        width="72"
        height="72"
        rx="2"
        className={`${fundo} stroke-contorno/60`}
      />
      <g className={`fill-none ${traco}`} strokeWidth="2.6">
        <path d="M14 47A22 22 0 0 1 58 47" />
        <path d="M21 47A15 15 0 0 1 51 47" />
        <path d="M28 47A8 8 0 0 1 44 47" />
      </g>
    </g>
  )
}
