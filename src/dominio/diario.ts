// O Diário (histórias 81 a 83, decisão 0030): as escutas da mais recente à
// mais antiga, por mês, com o filtro por ano e a distribuição das 11 notas.

import type { Escuta, Nota } from '../dados/banco'
import { nomeDoMes } from './datas'
import {
  comData,
  escutasEmOrdem,
  notaMedia,
  type EscutaComData,
} from './registro'

export interface EscutaDoDiario {
  escuta: EscutaComData
  /** A primeira escuta do disco; as outras são reescutas. */
  primeira: boolean
}

export interface MesDoDiario {
  /** AAAA-MM. */
  mes: string
  /** "dezembro de 2026". */
  nome: string
  escutas: EscutaDoDiario[]
}

/** Os anos com escuta, o mais novo primeiro, e quantas há em cada um. */
export function anosDoDiario(
  escutas: readonly Escuta[],
): { ano: string; quantas: number }[] {
  const contagem = new Map<string, number>()
  for (const { data } of comData(escutasEmOrdem(escutas))) {
    const ano = data.slice(0, 4)
    contagem.set(ano, (contagem.get(ano) ?? 0) + 1)
  }
  return [...contagem].map(([ano, quantas]) => ({ ano, quantas }))
}

/**
 * Os meses com escuta; `ano` filtra, mas a primeira escuta vale para tudo: num
 * disco já conhecido, sem data, a de um dia certo é uma reescuta.
 */
export function mesesDoDiario(
  escutas: readonly Escuta[],
  ano?: string,
): MesDoDiario[] {
  const emOrdem = escutasEmOrdem(escutas)
  const primeiras = new Map(emOrdem.map((e) => [e.albumId, e.id]))
  const meses = new Map<string, EscutaDoDiario[]>()
  for (const escuta of comData(emOrdem)) {
    if (ano && !escuta.data.startsWith(ano)) continue
    const mes = escuta.data.slice(0, 7)
    const item = {
      escuta,
      primeira: primeiras.get(escuta.albumId) === escuta.id,
    }
    const doMes = meses.get(mes)
    if (doMes) doMes.push(item)
    else meses.set(mes, [item])
  }
  return [...meses].map(([mes, doMes]) => ({
    mes,
    nome: `${nomeDoMes(mes)} de ${mes.slice(0, 4)}`,
    escutas: doMes,
  }))
}

export interface Distribuicao {
  /**
   * As dez notas, de 0,5 a 5, e quantas escutas têm cada uma. O 0 só entra
   * quando há nota antiga com ele (decisão 0045).
   */
  notas: { nota: Nota; quantas: number }[]
  /** Com uma casa; null sem nenhuma nota. */
  media: number | null
  semNota: number
}

export function distribuicaoDasNotas(escutas: readonly Escuta[]): Distribuicao {
  const dadas = escutas.flatMap(({ nota }) => (nota === undefined ? [] : nota))
  return {
    notas: Array.from({ length: 11 }, (_, i) => ({
      nota: i / 2,
      quantas: dadas.filter((nota) => nota === i / 2).length,
    })).filter(({ nota, quantas }) => nota > 0 || quantas > 0),
    media: notaMedia(dadas),
    semNota: escutas.length - dadas.length,
  }
}
