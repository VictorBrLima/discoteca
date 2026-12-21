// O bloco "Na época" (fase-1.md, Opinião primeiro; decisão 0028): quem estava
// na banda na data do disco e o que mudou desde o disco anterior.

import type { RelacaoDoArtistaMB } from './artista'
import { anoDe, compararDatas, ordenarPorData } from './datas'
import { compararNomes } from './texto'

/** O que a regra lê de um disco. */
export interface DiscoComData {
  id: string
  titulo: string
  data?: string | null
}

/**
 * Compara no que as duas datas têm em comum: 1997 e 1997-05-21 empatam, e
 * quem saiu "em 1997" ainda conta num disco de maio de 1997.
 */
function comparar(a: string, b: string): number {
  const partes = Math.min(a.length, b.length)
  const [x, y] = [a.slice(0, partes), b.slice(0, partes)]
  return x < y ? -1 : x > y ? 1 : 0
}

/** null: sem data para dizer, a relação fica fora. */
function estava(relacao: RelacaoDoArtistaMB, data: string): boolean | null {
  const { begin, end, ended, attributes } = relacao
  // "Original" sem data entrou no começo da banda: não falta nada.
  if (!begin && !attributes?.includes('original')) return null
  if (ended && !end) return null
  return (
    (!begin || comparar(begin, data) <= 0) && (!end || comparar(end, data) >= 0)
  )
}

/** Os integrantes na data, em ordem de nome; os sem datas ficam fora. */
export function formacaoNaData(
  relacoes: readonly RelacaoDoArtistaMB[],
  data: string,
): string[] {
  const nomes = new Map<string, string>()
  for (const r of relacoes)
    if (
      r.type === 'member of band' &&
      r.direction === 'backward' &&
      r.artist &&
      estava(r, data)
    )
      nomes.set(r.artist.id, r.artist.name)
  return [...nomes.values()].sort(compararNomes)
}

/** Há integrante que ficou fora por falta de datas? */
export function faltamDatas(relacoes: readonly RelacaoDoArtistaMB[]): boolean {
  const comData = new Map<string, boolean>()
  for (const r of relacoes)
    if (r.type === 'member of band' && r.direction === 'backward' && r.artist)
      comData.set(
        r.artist.id,
        comData.get(r.artist.id) === true || estava(r, '') !== null,
      )
  return [...comData.values()].includes(false)
}

/**
 * O disco logo antes na lista (os do modo da jornada ou os de estúdio). O
 * próprio disco pode não estar nela: um EP, com a jornada só de estúdio.
 */
export function discoAnterior<T extends DiscoComData>(
  discos: readonly T[],
  disco: DiscoComData,
): T | undefined {
  const { data } = disco
  if (!data) return undefined
  const emOrdem = ordenarPorData(discos.filter((d) => d.data))
  const lugar = emOrdem.findIndex((d) => d.id === disco.id)
  return lugar >= 0
    ? emOrdem[lugar - 1]
    : emOrdem.filter((d) => compararDatas(d.data, data) < 0).at(-1)
}

export interface Mudancas {
  /** Anos entre os dois discos; 0 no mesmo ano. */
  anos: number | null
  entrou: string[]
  saiu: string[]
}

export function mudancasDesde(
  relacoes: readonly RelacaoDoArtistaMB[],
  anterior: string,
  data: string,
): Mudancas {
  const antes = formacaoNaData(relacoes, anterior)
  const agora = formacaoNaData(relacoes, data)
  const [de, ate] = [anoDe(anterior), anoDe(data)]
  return {
    anos: de === null || ate === null ? null : ate - de,
    entrou: agora.filter((nome) => !antes.includes(nome)),
    saiu: antes.filter((nome) => !agora.includes(nome)),
  }
}
