// Nota da crítica (fase-1.md, Regras de domínio). `notaDe0a100` é o
// `normScore` do protótipo, com o sinal de menos Unicode trocado por "-" e
// sem deixar passar resultado inválido (fora de 0 a 100 ou NaN). `estrelas`
// substitui o `starsHTML`: devolve dados, e a tela desenha.

import { compararNomes } from './texto.ts'

export type Estrela = 'cheia' | 'meia' | 'vazia'

export interface NotaDaCritica {
  /** Quem deu a nota, como veio do Wikidata. */
  fonte: string
  /** A nota no formato original: "4.5/5", "92%", "A−". */
  nota: string
  /** Onde ler, quando a comunidade achou a página (decisão 0063). */
  url?: string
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

/** Uma linha do Wikidata sobre o disco: uma nota, um prêmio ou uma indicação. */
export interface AvaliacaoDoDisco {
  tipo: 'nota' | 'premio' | 'indicacao'
  /** O item da fonte ou do prêmio (QID); null na nota sem fonte. */
  id: string | null
  nome: string | null
  /** Só nas notas, como veio. */
  nota?: string
  ano: number | null
}

export interface CriticaDoDisco {
  /** 0 a 5 em meias estrelas; null sem nenhuma nota que converta. */
  media: number | null
  quantasNaMedia: number
  /** Cada fonte com a nota na escala dela: "4,5/5", "94/100". */
  fontes: NotaDaCritica[]
  premios: Array<{ nome: string; ano: number | null; ganhou: boolean }>
}

/**
 * A escala de cada fonte que o Wikidata costuma trazer sem ela (decisão
 * 0027): "5" do AllMusic é 5/5, "94" do Album of the Year é 94/100. A nota
 * sem escala de outra fonte aparece, mas não entra na média.
 */
const ESCALAS: Readonly<Record<string, number>> = {
  Q31181: 5, // AllMusic
  Q48989591: 100, // Album of the Year
  Q150248: 100, // Metacritic
  Q4778122: 10, // AnyDecentMusic?
  Q721140: 10, // Pitchfork
  Q33511: 5, // Rolling Stone
  Q1388362: 5, // Sputnikmusic
}

function comEscala(nota: string, fonte: string | null): string {
  const escala = fonte && Object.hasOwn(ESCALAS, fonte) && ESCALAS[fonte]
  return escala && /^\d+([.,]\d+)?$/.test(nota.trim())
    ? `${nota.trim()}/${escala}`
    : nota
}

/** O que a aba Crítica mostra, a partir das linhas do Wikidata. */
export function criticaDoDisco(
  linhas: readonly AvaliacaoDoDisco[],
): CriticaDoDisco {
  const porFonte = new Map<string, NotaDaCritica>()
  for (const { tipo, id, nome, nota } of linhas) {
    if (tipo !== 'nota' || nota === undefined) continue
    const fonte = nome ?? 'Fonte não informada'
    // Pelo item: duas fontes sem rótulo não são a mesma.
    const chave = id ?? fonte
    const atual = porFonte.get(chave)
    const nova = { fonte, nota: comEscala(nota, id) }
    // Repetida, a fonte conta uma vez: fica a primeira que converte.
    if (!atual || (notaDe0a100(atual.nota) === null && notaDe0a100(nova.nota)))
      porFonte.set(chave, nova)
  }
  const { estrelas: media, notas } = criticaEmEstrelas([...porFonte.values()])

  const ganhos = new Set(
    linhas.filter((l) => l.tipo === 'premio').map((l) => l.id),
  )
  const premios = new Map<string, CriticaDoDisco['premios'][number]>()
  for (const { tipo, id, nome, ano } of linhas) {
    if (tipo === 'nota' || !id || !nome) continue
    const ganhou = tipo === 'premio'
    if (!ganhou && ganhos.has(id)) continue
    if (!premios.has(id)) premios.set(id, { nome, ano, ganhou })
  }
  return {
    media,
    quantasNaMedia: notas.filter((n) => n.valor !== null).length,
    fontes: notas.map(({ fonte, nota }) => ({
      fonte,
      nota: nota.replaceAll('.', ','),
    })),
    premios: [...premios.values()].sort(
      (a, b) =>
        Number(b.ganhou) - Number(a.ganhou) ||
        (a.ano ?? Infinity) - (b.ano ?? Infinity) ||
        compararNomes(a.nome, b.nome),
    ),
  }
}

/** Cinco estrelas para um valor de 0 a 5 em meias estrelas. */
export function estrelas(valor: number): Estrela[] {
  return [1, 2, 3, 4, 5].map((i) =>
    valor >= i ? 'cheia' : valor >= i - 0.5 ? 'meia' : 'vazia',
  )
}
