// Sulcos (DESIGN.md): um anel por disco do artista, de fora para dentro.
// Ouvidos em tinta, o atual em mostarda (ocre no claro), os que faltam
// apagados; no centro, o selo cobalto com o furo.
interface PropsSulcos {
  /** Quantos discos da jornada já foram ouvidos. */
  ouvidos: number
  /** Posição do disco atual (1 = o primeiro); 0 quando não há disco atual. */
  atual: number
  /** Total de discos da jornada. */
  total: number
  /** Lado do desenho, em pixels. */
  tamanho: number
  /** Sem rótulo, o desenho é decorativo e fica oculto para leitores de tela. */
  rotulo?: string
  className?: string
}

export function Sulcos({
  ouvidos,
  atual,
  total,
  tamanho,
  rotulo,
  className,
}: PropsSulcos) {
  const centro = tamanho / 2
  const raioExterno = centro - 1.5
  const raioInterno = centro * (tamanho >= 72 ? 0.3 : 0.34)
  const passo = (raioExterno - raioInterno) / Math.max(1, total - 1)

  const aneis = Array.from({ length: total }, (_, k) => {
    const eAtual = k === atual - 1
    const ouvido = k < ouvidos
    const espessura = eAtual
      ? Math.max(1.6, tamanho / 34)
      : ouvido && tamanho >= 72
        ? 1.8
        : 1
    const cor = eAtual
      ? 'stroke-sulco-atual'
      : ouvido
        ? 'stroke-tinta'
        : 'stroke-sulco-apagado'
    return (
      <circle
        key={k}
        cx={centro}
        cy={centro}
        r={(raioExterno - k * passo).toFixed(2)}
        className={cor}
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
        className="fill-cobalto"
      />
      <circle
        cx={centro}
        cy={centro}
        r={Math.max(1.4, tamanho / 42).toFixed(1)}
        className="fill-fundo"
      />
    </svg>
  )
}
