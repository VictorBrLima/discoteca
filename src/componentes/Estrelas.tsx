// Estrelas em meias (DESIGN.md): 0 a 5, onze valores. Zero é nota; sem nota
// é undefined (histórias 45 e 46). As de leitura são uma imagem; as
// interativas são um slider, com o toque e o teclado.

import { useState, type KeyboardEvent } from 'react'
import type { Nota } from '../dados/banco'
import { textoDaNota } from '../dominio/registro'
import { CAMINHO_DA_ESTRELA } from './icones'

/** "3,5 de 5 estrelas", "0 de 5 estrelas" ou "Sem nota". */
export function textoDasEstrelas(nota: Nota | undefined): string {
  return nota === undefined ? 'Sem nota' : `${textoDaNota(nota)} de 5 estrelas`
}

/** Uma estrela: o contorno vazio e, por cima, o preenchimento cortado. */
function Estrela({ cheia, tamanho }: { cheia: number; tamanho: number }) {
  const desenho = (className: string) => (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      width={tamanho}
      height={tamanho}
      className={`block ${className}`}
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d={CAMINHO_DA_ESTRELA} />
    </svg>
  )
  return (
    <span
      className="relative flex-none"
      style={{ width: tamanho, height: tamanho }}
    >
      {desenho('fill-none stroke-contorno')}
      <span
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${cheia * 100}%` }}
      >
        {desenho('fill-estrela stroke-estrela-contorno')}
      </span>
    </span>
  )
}

/** Quanto cada uma das cinco estrelas fica cheia: 0, ½ ou 1. */
function preenchimentos(nota: Nota | undefined): number[] {
  return [1, 2, 3, 4, 5].map((k) =>
    nota === undefined ? 0 : nota >= k ? 1 : nota >= k - 0.5 ? 0.5 : 0,
  )
}

export function EstrelasDeLeitura({
  nota,
  tamanho = 18,
}: {
  nota: Nota | undefined
  tamanho?: 18 | 36
}) {
  return (
    <span
      role="img"
      aria-label={textoDasEstrelas(nota)}
      className="inline-flex gap-0.5 align-middle"
    >
      {preenchimentos(nota).map((cheia, i) => (
        <Estrela key={i} cheia={cheia} tamanho={tamanho} />
      ))}
    </span>
  )
}

/** Um passo de meia estrela; abaixo de 0 fica sem nota, acima de 5 fica 5. */
function passo(valor: Nota | undefined, direcao: 1 | -1): Nota | undefined {
  if (valor === undefined) return direcao > 0 ? 0 : undefined
  const novo = valor + direcao * 0.5
  return novo < 0 ? undefined : Math.min(5, novo)
}

/**
 * Toque: a metade esquerda dá meia estrela; tocar de novo na nota marcada a
 * tira, e a primeira meia estrela passa por ½, 0 e sem nota. Teclado: setas
 * de meia em meia (abaixo de 0 fica sem nota), Home dá 0, End dá 5, Delete
 * tira a nota.
 */
export function EstrelasInterativas({
  valor,
  aoMudar,
  rotuladoPor,
  tamanho = 36,
}: {
  valor: Nota | undefined
  aoMudar: (nota: Nota | undefined) => void
  /** id do texto que dá nome ao slider ("Sua nota", "Nota desta escuta"). */
  rotuladoPor: string
  tamanho?: 18 | 36
}) {
  // A prévia segue o mouse; o valor só muda no toque.
  const [previa, setPrevia] = useState<Nota | undefined>()

  function tocar(nota: Nota) {
    if (nota === 0.5 && valor === 0.5) aoMudar(0)
    else if (nota === 0.5 && valor === 0) aoMudar(undefined)
    else aoMudar(nota === valor ? undefined : nota)
  }

  function teclar(evento: KeyboardEvent) {
    const teclas: Record<string, () => Nota | undefined> = {
      ArrowRight: () => passo(valor, 1),
      ArrowUp: () => passo(valor, 1),
      ArrowLeft: () => passo(valor, -1),
      ArrowDown: () => passo(valor, -1),
      Home: () => 0,
      End: () => 5,
      Delete: () => undefined,
      Backspace: () => undefined,
    }
    const tecla = teclas[evento.key]
    if (!tecla) return
    evento.preventDefault()
    aoMudar(tecla())
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-labelledby={rotuladoPor}
      aria-valuemin={0}
      aria-valuemax={5}
      aria-valuenow={valor}
      aria-valuetext={textoDasEstrelas(valor)}
      onKeyDown={teclar}
      onPointerLeave={() => setPrevia(undefined)}
      className="inline-flex w-fit cursor-pointer gap-0.5 rounded-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-destaque"
    >
      {preenchimentos(previa ?? valor).map((cheia, i) => (
        <span key={i} className="relative">
          <Estrela cheia={cheia} tamanho={tamanho} />
          {[i + 0.5, i + 1].map((nota, lado) => (
            <span
              key={nota}
              aria-hidden="true"
              data-valor={nota}
              onClick={() => tocar(nota)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setPrevia(nota)
              }}
              className={`absolute inset-y-0 w-1/2 ${lado === 0 ? 'left-0' : 'right-0'}`}
            />
          ))}
        </span>
      ))}
    </div>
  )
}
