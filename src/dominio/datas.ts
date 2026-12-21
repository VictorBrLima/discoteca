// Datas do MusicBrainz, que podem ser parciais: "1997", "1997-06" ou
// "1997-06-16" (fase-1.md, Regras de domínio). `formatarData` é o `fmtDate`
// do protótipo. "Hoje" chega como parâmetro, no formato AAAA-MM-DD, para as
// regras continuarem puras.

// Com a extensão: o script do índice carrega este arquivo direto no Node.
import { compararNomes } from './texto.ts'

type Data = string | null | undefined

const MESES = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
]

/** Completa a data parcial para o primeiro dia: "1997" vale 1997-01-01. */
export function dataCompleta(data: Data): string | null {
  if (!data) return null
  const [ano, mes = '01', dia = '01'] = data.split('-')
  return `${ano}-${mes}-${dia}`
}

/** O ano da data, parcial ou completa; sem data, null. */
export function anoDe(data: Data): number | null {
  return data ? Number(data.slice(0, 4)) : null
}

/** Comparador para `sort` pela data completada, com as sem data no fim. */
export function compararDatas(a: Data, b: Data): number {
  const da = dataCompleta(a)
  const db = dataCompleta(b)
  if (da === db) return 0
  if (da === null) return 1
  if (db === null) return -1
  return da < db ? -1 : 1
}

/**
 * Ordem de lançamento: data completada, depois título em ordem alfabética;
 * sem data no fim. Devolve uma lista nova.
 */
export function ordenarPorData<T extends { titulo: string; data?: Data }>(
  itens: readonly T[],
): T[] {
  return [...itens].sort(
    (a, b) =>
      compararDatas(a.data, b.data) || compararNomes(a.titulo, b.titulo),
  )
}

/** Sem data conta como lançado: o disco entra no total do modo. */
export function foiLancado(data: Data, hoje: string): boolean {
  const completa = dataCompleta(data)
  return completa === null || completa <= hoje
}

export function formatarData(data: Data): string {
  if (!data) return 'data desconhecida'
  const [ano, mes, dia] = data.split('-')
  if (!mes) return ano
  const nomeDoMes = MESES[Number(mes) - 1]
  if (!dia) return `${nomeDoMes} ${ano}`
  return `${Number(dia)} ${nomeDoMes} ${ano}`
}

/** "dezembro" para "2026-12". */
export function nomeDoMes(mes: string): string {
  return new Date(`${mes}-01T00:00:00Z`).toLocaleDateString('pt-BR', {
    month: 'long',
    timeZone: 'UTC',
  })
}
