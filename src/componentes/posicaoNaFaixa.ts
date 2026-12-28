import type { Corte } from './enquadramento'

/** Onde fica o meio do rosto quando `visivel` da foto aparece, de 0 a 100. */
function posicao(centro: number, visivel: number): number {
  if (visivel >= 1) return 50
  const inicio = Math.min(Math.max(centro - visivel / 2, 0), 1 - visivel)
  return Math.round((inicio / (1 - visivel)) * 100)
}

/**
 * O `object-position` que põe o rosto no meio de uma faixa que a foto cobre.
 * `proporcao` é a largura da faixa sobre a altura.
 */
export function posicaoNaFaixa(corte: Corte, proporcao: number): string {
  const daFoto = 1000 / corte.altura
  const x = (corte.esquerda + corte.lado / 2) / 1000
  const y = (corte.topo + corte.lado / 2) / corte.altura
  return `${posicao(x, proporcao / daFoto)}% ${posicao(y, daFoto / proporcao)}%`
}
