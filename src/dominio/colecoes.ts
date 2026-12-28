// As coleções de faixas (fase-1.md, Telas, Minhas Músicas e Listas; decisão
// 0025): os grupos por artista, o texto copiado e o nome da lista. Funções
// puras; quem grava é src/dados.

import type {
  ItemDeLista,
  Lista,
  RetratoDeAlbum,
  RetratoDeFaixa,
} from '../dados/banco'
import type { FaixaParaGuardar } from '../dados/registro'
import { compararDatas } from './datas'
import type { DiscoDaEdicao } from './faixas'
import { chaveDaMusica } from './musicas'
import { lancamentoDe } from './registro'
import { compararNomes, normalizar } from './texto'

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
export function textoParaCopiar(
  faixas: readonly FaixaDeColecao[],
  ranking = false,
): string {
  return emLinhas(
    faixas.map(({ retrato }) => `${retrato.album.artista} — ${retrato.titulo}`),
    ranking,
  )
}

/** Num ranking (decisão 0092), cada linha começa pelo lugar. */
const emLinhas = (linhas: readonly string[], ranking: boolean): string =>
  (ranking ? linhas.map((l, i) => `${i + 1}. ${l}`) : linhas).join('\n')

/** "Artista — Disco", um por linha, na ordem recebida. */
export function discosParaCopiar(
  discos: readonly RetratoDeAlbum[],
  ranking = false,
): string {
  return emLinhas(
    discos.map((d) => `${d.artista} — ${d.titulo}`),
    ranking,
  )
}

/** "Nenhuma faixa", "1 faixa", "12 faixas". */
export function contarAsFaixas(quantas: number): string {
  if (quantas === 0) return 'Nenhuma faixa'
  return quantas === 1 ? '1 faixa' : `${quantas} faixas`
}

/** Na ordem de inclusão (história 78), ou na que a pessoa pôs. */
export function itensEmOrdem(itens: readonly ItemDeLista[]): ItemDeLista[] {
  // As horas em ISO comparam como texto na mesma ordem do tempo.
  return [...itens].sort((a, b) =>
    a.criadoEm === b.criadoEm ? 0 : a.criadoEm < b.criadoEm ? -1 : 1,
  )
}

/** A lista com o item `de` no lugar `para`; os do meio andam uma casa. */
export function porNoLugar<T>(
  lista: readonly T[],
  de: number,
  para: number,
): T[] {
  if (!(de in lista) || !(para in lista)) return [...lista]
  return lista.toSpliced(de, 1).toSpliced(para, 0, lista[de])
}

/**
 * Os itens nesta ordem, com as mesmas horas trocadas entre eles: a hora de
 * inclusão é a ordem da lista, aqui e no servidor (decisão 0090). Duas horas
 * iguais ganham um milissegundo entre elas.
 */
export function comAsHorasNaOrdem(
  emOrdem: readonly ItemDeLista[],
): ItemDeLista[] {
  let anterior = -Infinity
  const horas = emOrdem
    .map((i) => Date.parse(i.criadoEm))
    .sort((a, b) => a - b)
    .map((hora) => (anterior = Math.max(hora, anterior + 1)))
  return emOrdem.map((item, i) => ({
    ...item,
    criadoEm: new Date(horas[i]).toISOString(),
  }))
}

/** As faixas de uma edição, prontas para guardar. */
export function faixasParaGuardar(
  album: RetratoDeAlbum,
  edicaoId: string,
  discos: readonly DiscoDaEdicao[],
): FaixaParaGuardar[] {
  return discos.flatMap(({ disco, faixas }) =>
    faixas.map((f) => ({
      gravacaoId: f.gravacaoId,
      albumId: album.albumId,
      edicaoId,
      retrato: { titulo: f.titulo, posicao: `${disco}.${f.posicao}`, album },
    })),
  )
}

/**
 * A faixa procurada entre as da edição: pela gravação ou, se a edição traz
 * outra, pelo título.
 */
export function acharFaixa(
  procurada: { gravacaoId: string; titulo: string },
  faixas: readonly FaixaParaGuardar[],
): FaixaParaGuardar | undefined {
  const titulo = normalizar(procurada.titulo)
  return (
    faixas.find((f) => f.gravacaoId === procurada.gravacaoId) ??
    faixas.find((f) => normalizar(f.retrato.titulo) === titulo)
  )
}

/**
 * Os itens que são a música da busca: a mesma gravação ou a mesma música do
 * artista em outra, porque a lista guarda a gravação da edição de onde veio.
 * Vale também para os ♥.
 */
export const itensDaMusica = <
  T extends Pick<ItemDeLista, 'gravacaoId' | 'retrato'>,
>(
  itens: readonly T[],
  musica: { gravacaoId: string; chave: string },
): T[] =>
  itens.filter(
    ({ gravacaoId, retrato }) =>
      gravacaoId === musica.gravacaoId ||
      chaveDaMusica({
        nome: retrato.titulo,
        artistaMbid: retrato.album.artistaId,
      }) === musica.chave,
  )

/** Por artista e, em cada um, por ano. */
export const discosPorArtista = (
  discos: readonly RetratoDeAlbum[],
): RetratoDeAlbum[] =>
  [...discos].sort(
    (a, b) =>
      compararNomes(a.artista, b.artista) || (a.ano ?? 0) - (b.ano ?? 0),
  )

/** Os discos de uma lista, na ordem dela e sem repetir. */
export function discosDaLista(
  lista: Lista,
  itens: readonly ItemDeLista[],
): RetratoDeAlbum[] {
  const discos =
    lista.discos ??
    itensEmOrdem(itens.filter((i) => i.listaId === lista.id)).map(
      (i) => i.retrato.album,
    )
  return [...new Map(discos.map((d) => [d.albumId, d])).values()]
}

/** As capas do mosaico: quatro ou, sem quatro discos diferentes, uma. */
export const capasDoMosaico = <T>(discos: readonly T[]): T[] =>
  discos.slice(0, discos.length < 4 ? 1 : 4)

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

/** "12 discos", "12 faixas" ou, num ranking, "Ranking · 12 faixas". */
export function tamanhoDaLista(lista: {
  discos?: readonly unknown[]
  itens: readonly unknown[]
  ranking?: boolean
}): string {
  const quantos = lista.discos
    ? contarOsDiscos(lista.discos.length)
    : contarAsFaixas(lista.itens.length)
  return lista.ranking ? `Ranking · ${quantos}` : quantos
}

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
