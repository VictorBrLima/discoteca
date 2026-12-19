import { agruparSulcos, type EstadoNaJornada } from '../dominio/jornada'

// Sulcos (DESIGN.md): um anel por disco do artista, de fora para dentro.
// Ouvidos em tinta, o atual em mostarda (ocre no claro), os que faltam e os
// abandonados apagados; no centro, o selo com o furo. Quando os discos não
// cabem, cada anel é um grupo deles.
interface PropsSulcos {
  /** O estado de cada disco, na ordem da jornada. */
  discos: readonly EstadoNaJornada[]
  /** Lado do desenho, em pixels. */
  tamanho: number
  /** Sem rótulo, o desenho é decorativo e fica oculto para leitores de tela. */
  rotulo?: string
  className?: string
}

/** Entre um anel e outro, em pixels: menos que isso, viram uma mancha. */
const PASSO_MINIMO = 1.5

const CORES: Record<EstadoNaJornada, string> = {
  atual: 'stroke-sulco-atual',
  ouvido: 'stroke-tinta',
  abandonado: 'stroke-sulco-apagado',
  falta: 'stroke-sulco-apagado',
}

export function Sulcos({ discos, tamanho, rotulo, className }: PropsSulcos) {
  const centro = tamanho / 2
  const raioExterno = centro - 1.5
  const raioInterno = centro * (tamanho >= 72 ? 0.3 : 0.34)
  const largura = raioExterno - raioInterno
  const estados = agruparSulcos(discos, Math.floor(largura / PASSO_MINIMO) + 1)
  const passo = largura / Math.max(1, estados.length - 1)

  const aneis = estados.map((estado, k) => {
    const espessura =
      estado === 'atual'
        ? Math.max(1.6, tamanho / 34)
        : estado === 'ouvido' && tamanho >= 72 && passo > 2
          ? 1.8
          : 1
    return (
      <circle
        key={k}
        cx={centro}
        cy={centro}
        r={(raioExterno - k * passo).toFixed(2)}
        className={CORES[estado]}
        strokeWidth={espessura.toFixed(1)}
      />
    )
  })

  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox={`0 0 ${tamanho} ${tamanho}`}
      className={className}
      {...(rotulo
        ? { role: 'img', 'aria-label': rotulo }
        : { 'aria-hidden': true, focusable: false })}
    >
      <g fill="none">{aneis}</g>
      <circle
        cx={centro}
        cy={centro}
        r={(raioInterno * 0.74).toFixed(1)}
        className="fill-sulco-selo"
      />
      <circle
        cx={centro}
        cy={centro}
        r={Math.max(1.4, tamanho / 42).toFixed(1)}
        className="fill-sulco-furo"
      />
    </svg>
  )
}
