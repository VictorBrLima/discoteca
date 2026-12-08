// Nota da crítica (fase-1.md, Regras de domínio). `notaDe0a100` é o
// `normScore` do protótipo, com o sinal de menos Unicode trocado por "-" e
// sem deixar passar resultado inválido (fora de 0 a 100 ou NaN). `estrelas`
// substitui o `starsHTML`: devolve dados, e a tela desenha.

export type Estrela = 'cheia' | 'meia' | 'vazia'

export interface NotaDaCritica {
  /** Quem deu a nota, como veio do Wikidata. */
  fonte: string
  /** A nota no formato original: "4.5/5", "92%", "A−". */
  nota: string
}

const LETRAS: Record<string, number> = {
  'A+': 98,
  A: 95,
  'A-': 91,
  'B+': 87,
  B: 83,
  'B-': 80,
  'C+': 77,
  C: 73,
  'C-': 70,
  'D+': 67,
  D: 63,
  'D-': 60,
  E: 50,
  F: 40,
}

const FRACAO = /^([\d.]+)\s*\/\s*([\d.]+)$/
const PORCENTAGEM = /^([\d.]+)\s*%$/

function converter(texto: string): number | null {
  const limpo = texto.trim().replace(',', '.').replace('−', '-')
  const fracao = FRACAO.exec(limpo)
  if (fracao) {
    const divisor = Number(fracao[2])
    return divisor > 0 ? (Number(fracao[1]) / divisor) * 100 : null
  }
  const porcentagem = PORCENTAGEM.exec(limpo)
  if (porcentagem) return Number(porcentagem[1])
  return LETRAS[limpo.toUpperCase()] ?? null
}

/** A nota convertida para 0 a 100, ou null se não converte. */
export function notaDe0a100(texto: string): number | null {
  const valor = converter(texto)
  if (valor === null || !Number.isFinite(valor)) return null
  const arredondado = Math.round(valor)
  return arredondado >= 0 && arredondado <= 100 ? arredondado : null
}

/**
 * A média da crítica em meias estrelas (0 a 5): a média das notas
 * convertidas, arredondada à dezena e dividida por 20. Cada nota volta com
 * o valor convertido, ou null para aparecer no formato original.
 */
export function criticaEmEstrelas(notas: readonly NotaDaCritica[]): {
  estrelas: number | null
  notas: Array<NotaDaCritica & { valor: number | null }>
} {
  const comValor = notas.map((n) => ({ ...n, valor: notaDe0a100(n.nota) }))
  const valores = comValor.flatMap((n) => (n.valor === null ? [] : [n.valor]))
  if (valores.length === 0) return { estrelas: null, notas: comValor }
  const media = valores.reduce((soma, v) => soma + v, 0) / valores.length
  return { estrelas: (Math.round(media / 10) * 10) / 20, notas: comValor }
}

/** Cinco estrelas para um valor de 0 a 5 em meias estrelas. */
export function estrelas(valor: number): Estrela[] {
  return [1, 2, 3, 4, 5].map((i) =>
    valor >= i ? 'cheia' : valor >= i - 0.5 ? 'meia' : 'vazia',
  )
}
