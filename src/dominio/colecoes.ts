// As coleções de faixas (fase-1.md, Telas, Minhas Músicas e Listas; decisão
// 0025): os grupos por artista, o texto copiado e o nome da lista. Funções
// puras; quem grava é src/dados.

import type {
  ItemDeLista,
  Lista,
  RetratoDeAlbum,
  RetratoDeFaixa,
} from '../dados/banco'
import { compararDatas } from './datas'
import { lancamentoDe } from './registro'
import { compararNomes } from './texto'

/** O que as regras leem; a `Favorita` e o `ItemDeLista` do banco servem. */
export interface FaixaDeColecao {
  retrato: RetratoDeFaixa
}

export interface GrupoDoArtista<T> {
  artistaId: string
  artista: string
  faixas: T[]
}

/** "2.5" vira [2, 5]: como texto, a faixa 10 viria antes da 2. */
const discoEFaixa = (posicao: string) => posicao.split('.').map(Number)

/** Por lançamento do álbum e, dentro dele, por disco e faixa. */
function compararFaixas(a: RetratoDeFaixa, b: RetratoDeFaixa): number {
  const [discoA, faixaA] = discoEFaixa(a.posicao)
  const [discoB, faixaB] = discoEFaixa(b.posicao)
  return (
    compararDatas(lancamentoDe(a.album), lancamentoDe(b.album)) ||
    compararNomes(a.album.titulo, b.album.titulo) ||
    // Dois discos de mesmo título e data não podem misturar as faixas.
    compararNomes(a.album.albumId, b.album.albumId) ||
    discoA - discoB ||
    faixaA - faixaB
  )
}

/** Os artistas em ordem alfabética, cada um com as faixas em ordem. */
export function faixasPorArtista<T extends FaixaDeColecao>(
  faixas: readonly T[],
): GrupoDoArtista<T>[] {
  const grupos = new Map<string, GrupoDoArtista<T>>()
  for (const faixa of faixas) {
    const { artistaId, artista } = faixa.retrato.album
    const grupo = grupos.get(artistaId) ?? { artistaId, artista, faixas: [] }
    grupo.faixas.push(faixa)
    grupos.set(artistaId, grupo)
  }
  for (const { faixas } of grupos.values())
    faixas.sort((a, b) => compararFaixas(a.retrato, b.retrato))
  return [...grupos.values()].sort((a, b) =>
    compararNomes(a.artista, b.artista),
  )
}

/** "Artista — Faixa", uma por linha, na ordem recebida (história 77). */
export function textoParaCopiar(faixas: readonly FaixaDeColecao[]): string {
  return faixas
    .map(({ retrato }) => `${retrato.album.artista} — ${retrato.titulo}`)
    .join('\n')
}

/** "Artista — Disco", um por linha, na ordem recebida. */
export function discosParaCopiar(discos: readonly RetratoDeAlbum[]): string {
  return discos.map((d) => `${d.artista} — ${d.titulo}`).join('\n')
}

/** "Nenhuma faixa", "1 faixa", "12 faixas". */
export function contarAsFaixas(quantas: number): string {
  if (quantas === 0) return 'Nenhuma faixa'
  return quantas === 1 ? '1 faixa' : `${quantas} faixas`
}

/** Na ordem de inclusão (história 78). */
export function itensEmOrdem(itens: readonly ItemDeLista[]): ItemDeLista[] {
  // As horas em ISO comparam como texto na mesma ordem do tempo.
  return [...itens].sort((a, b) =>
    a.criadoEm === b.criadoEm ? 0 : a.criadoEm < b.criadoEm ? -1 : 1,
  )
}

/** Uma lista de discos (decisão 0065), com os discos nela mesma. */
export type ListaDeDiscos = Lista & { discos: RetratoDeAlbum[] }

export const ehDeDiscos = (lista: Lista): lista is ListaDeDiscos =>
  lista.discos !== undefined

/** Quantos discos cabem numa lista: ela sobe inteira a cada mudança. */
export const LIMITE_DE_DISCOS_NA_LISTA = 300

/** "1 faixa copiada." ou "2 faixas copiadas." */
export const avisoDeCopia = (quantas: number) =>
  `${contarAsFaixas(quantas)} ${quantas === 1 ? 'copiada' : 'copiadas'}.`

/** "Nenhum disco", "1 disco", "12 discos". */
export function contarOsDiscos(quantos: number): string {
  if (quantos === 0) return 'Nenhum disco'
  return quantos === 1 ? '1 disco' : `${quantos} discos`
}

/** O tamanho de uma lista publicada: "12 discos" ou "12 faixas". */
export const tamanhoDaLista = (lista: {
  discos?: readonly unknown[]
  itens: readonly unknown[]
}): string =>
  lista.discos
    ? contarOsDiscos(lista.discos.length)
    : contarAsFaixas(lista.itens.length)

/** Em ordem alfabética; as de nome igual, da mais antiga à mais nova. */
export function listasEmOrdem(listas: readonly Lista[]): Lista[] {
  return [...listas].sort(
    (a, b) =>
      compararNomes(a.nome, b.nome) || (a.criadoEm < b.criadoEm ? -1 : 1),
  )
}

/** Limite do nome da lista, em caracteres. */
export const LIMITE_DO_NOME_DA_LISTA = 60

export type NomeConferido = { nome: string } | { recusa: 'vazio' | 'longo' }

/** O nome como será guardado, sem espaços nas pontas, ou por que não serve. */
export function conferirNomeDaLista(texto: string): NomeConferido {
  const nome = texto.trim()
  if (!nome) return { recusa: 'vazio' }
  // Conta cada emoji como um.
  if ([...nome].length > LIMITE_DO_NOME_DA_LISTA) return { recusa: 'longo' }
  return { nome }
}
