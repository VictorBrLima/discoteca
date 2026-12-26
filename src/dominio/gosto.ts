// A compatibilidade de gosto com outra pessoa (decisão 0068): só com as notas
// que ela publicou e eu posso ver, nos discos a que eu também dei nota.

import type { Nota, RetratoDeAlbum } from '../dados/banco'

/** Com menos do que isto, uma coincidência pareceria gosto. */
export const DISCOS_PARA_COMPARAR = 5
/** Quantos discos cada lista mostra. */
const EM_CADA_LISTA = 3
/** Cada meia estrela de diferença num disco. */
const PONTOS_POR_MEIA_ESTRELA = 20

export interface NotaPublicada {
  retrato: RetratoDeAlbum
  nota: Nota
}

export interface DiscoEmComum {
  retrato: RetratoDeAlbum
  minha: Nota
  dela: Nota
}

export interface Gosto {
  emComum: number
  /** De 0 a 100; ausente com menos de DISCOS_PARA_COMPARAR. */
  percentual?: number
  /** No máximo meia estrela de diferença, os de nota mais alta primeiro. */
  concordam: DiscoEmComum[]
  /** Uma estrela e meia ou mais, da maior diferença. */
  discordam: DiscoEmComum[]
}

const diferenca = (d: DiscoEmComum) => Math.abs(d.minha - d.dela)

/** `dela` vem da publicação mais nova: a primeira nota de cada disco vale. */
export function compararGosto(
  minhas: ReadonlyMap<string, Nota>,
  dela: readonly NotaPublicada[],
): Gosto {
  const vistos = new Map<string, DiscoEmComum>()
  for (const { retrato, nota } of dela) {
    const minha = minhas.get(retrato.albumId)
    if (minha !== undefined && !vistos.has(retrato.albumId))
      vistos.set(retrato.albumId, { retrato, minha, dela: nota })
  }
  const discos = [...vistos.values()]
  if (discos.length < DISCOS_PARA_COMPARAR)
    return { emComum: discos.length, concordam: [], discordam: [] }
  const pontos = discos.map((d) =>
    Math.max(0, 100 - diferenca(d) * 2 * PONTOS_POR_MEIA_ESTRELA),
  )
  return {
    emComum: discos.length,
    percentual: Math.round(
      pontos.reduce((soma, p) => soma + p, 0) / pontos.length,
    ),
    concordam: discos
      .filter((d) => diferenca(d) <= 0.5)
      .sort((a, b) => b.minha + b.dela - (a.minha + a.dela))
      .slice(0, EM_CADA_LISTA),
    discordam: discos
      .filter((d) => diferenca(d) >= 1.5)
      .sort((a, b) => diferenca(b) - diferenca(a))
      .slice(0, EM_CADA_LISTA),
  }
}

export function nomeDoGosto(percentual: number): string {
  if (percentual >= 85) return 'Gosto muito parecido'
  if (percentual >= 70) return 'Gosto parecido'
  if (percentual >= 50) return 'Gosto com diferenças'
  return 'Gosto bem diferente'
}
