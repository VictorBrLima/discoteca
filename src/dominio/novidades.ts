// Novidades (Fase 6, docs/fase-6.md): Em alta por país, lançamentos e Por vir
// dos artistas seguidos e de cada país, e as recomendações. Tudo sem rede:
// as fontes ficam com as telas.

import type { Escuta } from '../dados/banco'
import { ARTISTAS_DOS_LANCAMENTOS, artistasDosLancamentos } from './inicio'
import type { Trilha } from './trilhas'
import { discosEmOrdem } from './trilhas'

/** Um álbum do Em alta de um país, achado no MusicBrainz. */
export interface AlbumEmAltaNoPais {
  posicao: number
  albumId: string
  titulo: string
  artista: string
  artistaId: string
  /** Os grupos de que o artista faz parte; ausente sem eles. */
  grupos?: string[]
}

/** O arquivo que o job diário gera (decisão 0035). */
export interface EmAltaPorPais {
  /** Instante ISO em que o arquivo foi gerado. */
  geradoEm: string
  paises: { codigo: string; nome: string; albuns: AlbumEmAltaNoPais[] }[]
}

/**
 * Um disco por artista ou grupo, o mais alto do ranking (decisão 0098): sem
 * isto, os discos de um grupo e os de cada integrante tomam a lista.
 */
export function umPorArtista<
  T extends { artistaId?: string; grupos?: readonly string[] },
>(albuns: readonly T[]): T[] {
  const vistos = new Set<string>()
  return albuns.filter(({ artistaId, grupos = [] }) => {
    if (!artistaId) return true
    const deQuem = [artistaId, ...grupos]
    if (deQuem.some((id) => vistos.has(id))) return false
    for (const id of deQuem) vistos.add(id)
    return true
  })
}

/** Os países dos lançamentos e do Por vir, pelo país da edição; `no` é o nome com a preposição. */
export const PAISES_DOS_LANCAMENTOS = [
  { codigo: 'BR', nome: 'Brasil', no: 'no Brasil' },
  { codigo: 'PT', nome: 'Portugal', no: 'em Portugal' },
  { codigo: 'US', nome: 'Estados Unidos', no: 'nos Estados Unidos' },
  { codigo: 'GB', nome: 'Reino Unido', no: 'no Reino Unido' },
] as const

/** Quantos dias para a frente o Por vir procura. */
export const DIAS_POR_VIR = 365

/** Quantos dias para trás contam como lançamento de um país. */
export const DIAS_DO_PAIS = 30

/** AAAA-MM-DD somado de `dias` (negativo volta). */
export function somarDias(hoje: string, dias: number): string {
  const data = new Date(`${hoje}T12:00:00Z`)
  data.setUTCDate(data.getUTCDate() + dias)
  return data.toISOString().slice(0, 10)
}

/**
 * Os artistas dos lançamentos e do Por vir: os seguidos primeiro, o seguido
 * por último antes; depois os das jornadas e das escutas.
 */
export function artistasDasNovidades(
  seguidos: readonly { artistaId: string; seguidoEm: string }[],
  escutas: readonly Escuta[],
  jornadas: readonly { artistaId: string }[],
): string[] {
  const deles = [...seguidos]
    .sort((a, b) => b.seguidoEm.localeCompare(a.seguidoEm))
    .map((s) => s.artistaId)
  return [
    ...new Set([...deles, ...artistasDosLancamentos(escutas, jornadas)]),
  ].slice(0, ARTISTAS_DOS_LANCAMENTOS)
}

export interface DiscoForaDaCaixa {
  trilha: Trilha
  disco: Trilha['discos'][number]
}

/**
 * Saia da caixa: discos-chave das trilhas de gênero que a pessoa ainda não
 * ouviu, da trilha que ela menos ouviu para a que mais ouviu, um de cada
 * década por vez, para variar de época.
 */
export function saiaDaCaixa(
  trilhas: readonly Trilha[],
  comEscuta: ReadonlySet<string>,
  quantos = 6,
): DiscoForaDaCaixa[] {
  const ouvidos = (t: Trilha) =>
    t.discos.filter((d) => comEscuta.has(d.albumId)).length
  const ordem = [...trilhas].sort((a, b) => ouvidos(a) - ouvidos(b))
  // Uma fila por trilha, alternando as décadas dela; a de número i começa
  // pela década de número i, para as primeiras não serem todas antigas.
  const filas = ordem.map((trilha, i) => {
    const porDecada = new Map<number, DiscoForaDaCaixa[]>()
    for (const disco of discosEmOrdem(trilha))
      if (!comEscuta.has(disco.albumId))
        porDecada.set(disco.decada, [
          ...(porDecada.get(disco.decada) ?? []),
          { trilha, disco },
        ])
    const decadas = [...porDecada.values()]
    const inicio = decadas.length ? i % decadas.length : 0
    const alternadas = [...decadas.slice(inicio), ...decadas.slice(0, inicio)]
    const fila: DiscoForaDaCaixa[] = []
    for (let n = 0; alternadas.some((d) => n < d.length); n++)
      for (const discos of alternadas) if (discos[n]) fila.push(discos[n])
    return fila
  })
  const escolhidos: DiscoForaDaCaixa[] = []
  while (escolhidos.length < quantos && filas.some((f) => f.length > 0))
    for (const fila of filas) {
      if (escolhidos.length === quantos) break
      const proximo = fila.shift()
      // O mesmo disco pode estar em duas trilhas.
      if (
        proximo &&
        !escolhidos.some((e) => e.disco.albumId === proximo.disco.albumId)
      )
        escolhidos.push(proximo)
    }
  return escolhidos
}

/** "Atualizado em 23 de dezembro". */
export function textoDaAtualizacao(geradoEm: string): string {
  const data = new Date(geradoEm)
  return `Atualizado em ${data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`
}
