// O Início em duas colunas (F1-16, decisão 0032): as últimas resenhas, os
// artistas que servem de referência para as recomendações e os que entram na
// busca de lançamentos. Tudo sem rede: as fontes ficam com as telas.

import type { Escuta } from '../dados/banco'
import { comData, escutasEmOrdem, type EscutaComData } from './registro'

/** Uma escuta com resenha, a mais nova primeiro. */
export function ultimasResenhas(
  escutas: readonly Escuta[],
  quantas = 3,
): Escuta[] {
  return escutasEmOrdem(escutas)
    .filter((e) => e.resenha?.trim())
    .slice(0, quantas)
}

/** Quantas escutas, das mais novas, servem de referência às recomendações. */
export const ESCUTAS_DE_REFERENCIA = 20

export interface ArtistaDeReferencia {
  id: string
  nome: string
}

/**
 * Os artistas das escutas mais recentes, cada um uma vez: primeiro os de nota
 * 4 ou mais; sem nota alta, os ouvidos por último. Só as últimas escutas
 * contam, para a recomendação seguir o que a pessoa ouve agora.
 */
export function artistasDeReferencia(
  escutas: readonly Escuta[],
  quantos = 3,
): ArtistaDeReferencia[] {
  const emOrdem = escutasEmOrdem(escutas)
    .slice(0, ESCUTAS_DE_REFERENCIA)
    .filter((e) => e.retrato.artistaId)
  const bemAvaliadas = emOrdem.filter((e) => (e.nota ?? 0) >= 4)
  const vistos = new Set<string>()
  const artistas: ArtistaDeReferencia[] = []
  for (const { retrato } of [...bemAvaliadas, ...emOrdem]) {
    if (artistas.length === quantos) break
    if (vistos.has(retrato.artistaId)) continue
    vistos.add(retrato.artistaId)
    artistas.push({ id: retrato.artistaId, nome: retrato.artista })
  }
  return artistas
}

interface Parecido {
  id: string
  nome: string
  /** O disco a mostrar, quando já veio com a lista (decisão 0077). */
  disco?: { id: string; titulo: string } | null
}

export interface Recomendacao {
  artista: Parecido
  /** O artista ouvido que levou a esta recomendação. */
  porque: ArtistaDeReferencia
}

/**
 * Um parecido de cada referência por vez, o mais parecido primeiro, sem os
 * artistas que a pessoa já conhece (escutas, jornadas, Quero ouvir).
 */
export function recomendar(
  parecidos: readonly {
    referencia: ArtistaDeReferencia
    artistas: readonly Parecido[]
  }[],
  conhecidos: ReadonlySet<string>,
  quantas = 6,
): Recomendacao[] {
  const usados = new Set(conhecidos)
  const filas = parecidos.map(({ referencia, artistas }) => ({
    referencia,
    restantes: artistas.filter((a) => !conhecidos.has(a.id)),
  }))
  const recomendacoes: Recomendacao[] = []
  while (
    recomendacoes.length < quantas &&
    filas.some((f) => f.restantes.length > 0)
  )
    for (const fila of filas) {
      if (recomendacoes.length === quantas) break
      let artista = fila.restantes.shift()
      while (artista && usados.has(artista.id)) artista = fila.restantes.shift()
      if (!artista) continue
      usados.add(artista.id)
      recomendacoes.push({ artista, porque: fila.referencia })
    }
  return recomendacoes
}

/** O de mais escutas; no empate ou sem escutas, o primeiro da lista. */
export function maisOuvido<T extends { id: string }>(
  discos: readonly T[],
  escutas: ReadonlyMap<string, number>,
): T | undefined {
  const de = (disco: T) => escutas.get(disco.id) ?? 0
  return discos.reduce<T | undefined>(
    (melhor, disco) => (melhor && de(melhor) >= de(disco) ? melhor : disco),
    undefined,
  )
}

/** Quantos artistas entram na busca de lançamentos: a consulta tem limite. */
export const ARTISTAS_DOS_LANCAMENTOS = 25

/** Quantos dias para trás contam como lançamento recente. */
export const DIAS_DE_LANCAMENTO = 120

/** Os artistas das jornadas e das escutas, o mais recente primeiro. */
export function artistasDosLancamentos(
  escutas: readonly Escuta[],
  jornadas: readonly { artistaId: string }[],
): string[] {
  const ids = [
    ...jornadas.map((j) => j.artistaId),
    ...escutasEmOrdem(escutas).map((e) => e.retrato.artistaId),
  ].filter(Boolean)
  return [...new Set(ids)].slice(0, ARTISTAS_DOS_LANCAMENTOS)
}

/** O começo da janela de lançamentos, AAAA-MM-DD, a partir de hoje. */
export function inicioDosLancamentos(hoje: string): string {
  const data = new Date(`${hoje}T12:00:00Z`)
  data.setUTCDate(data.getUTCDate() - DIAS_DE_LANCAMENTO)
  return data.toISOString().slice(0, 10)
}

/**
 * O que a pessoa ouviu neste dia e mês em outros anos, do mais recente ao mais
 * antigo; cada disco aparece uma vez.
 */
export function ouvidosNesteDia(
  escutas: readonly Escuta[],
  hoje: string,
): EscutaComData[] {
  const vistos = new Set<string>()
  return comData(escutasEmOrdem(escutas))
    .filter(
      ({ data }) =>
        data.slice(4) === hoje.slice(4) && data.slice(0, 4) < hoje.slice(0, 4),
    )
    .filter((e) => !vistos.has(e.albumId) && vistos.add(e.albumId))
}
