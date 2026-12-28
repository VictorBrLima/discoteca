// Regras do registro de escutas (fase-1.md, Dados do usuário; decisões 0013
// e 0019): situação calculada, dia e nota válidos, a escuta mais recente,
// Sua nota e a nota média do artista. Funções puras; quem grava é src/dados.

import type {
  Escuta,
  Nota,
  RetratoDeAlbum,
  SituacaoGuardada,
} from '../dados/banco'
import { anoDe } from './datas'

/** O disco como o registro guarda, com o nome do artista da página. */
export function retratoDoDisco(
  disco: { id: string; titulo: string; data?: string | null },
  artista: string,
  artistaId: string,
): RetratoDeAlbum {
  return {
    albumId: disco.id,
    titulo: disco.titulo,
    artista,
    artistaId,
    ano: anoDe(disco.data),
    // O MusicBrainz manda '' quando não sabe a data.
    data: disco.data || null,
  }
}

/** A data de lançamento do retrato; um registro antigo só tem o ano. */
export function lancamentoDe({ data, ano }: RetratoDeAlbum): string | null {
  return data ?? (ano === null ? null : String(ano))
}

/** A situação mostrada: a guardada, ou Ouvido quando há escuta. */
export type Situacao = SituacaoGuardada | 'ouvido'

/**
 * Ouvido vence a situação guardada quando o álbum tem escuta; sem escuta,
 * volta a guardada (história 50). undefined é "sem situação".
 */
export function situacaoDoAlbum(
  guardada: SituacaoGuardada | undefined,
  quantasEscutas: number,
): Situacao | undefined {
  return quantasEscutas > 0 ? 'ouvido' : guardada
}

/** 0,5 a 5 em passos de 0,5: as dez notas que se podem dar (decisão 0045). */
export function notaValida(nota: unknown): nota is Nota {
  return (
    typeof nota === 'number' &&
    nota >= 0.5 &&
    nota <= 5 &&
    Number.isInteger(nota * 2)
  )
}

/** A nota que pode estar guardada: as de hoje e o 0 de antes da 0045. */
export function notaGuardadaValida(nota: unknown): nota is Nota {
  return nota === 0 || notaValida(nota)
}

/** O dia de hoje no fuso do aparelho, AAAA-MM-DD. */
export function hojeLocal(agora: Date): string {
  // toISOString daria o dia do UTC: 23h30 em São Paulo já é amanhã lá.
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`
}

/** Um dia real no formato AAAA-MM-DD, até hoje (história 44). */
export function diaValido(dia: string, hoje: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false
  // Um dia que não existe (30 de fevereiro) volta diferente de Date.UTC.
  const [ano, mes, dd] = dia.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes - 1, dd))
  const existe =
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dd
  // AAAA-MM-DD compara como texto na mesma ordem das datas.
  return existe && dia <= hoje
}

/** Limite da anotação de cada faixa, em caracteres (decisão 0047). */
export const LIMITE_DA_ANOTACAO = 2000

export function anotacaoValida(texto: string): boolean {
  return [...texto].length <= LIMITE_DA_ANOTACAO
}

/** Uma escuta de um dia certo. */
export type EscutaComData = Escuta & { data: string }

/**
 * As escutas que têm dia: as do Diário, dos números e da Retrospectiva. As
 * sem data são de discos que o usuário já conhecia (decisão 0051).
 */
export const comData = (escutas: readonly Escuta[]): EscutaComData[] =>
  escutas.filter((e): e is EscutaComData => e.data !== undefined)

/**
 * O dia e a criação: comparam como texto na mesma ordem do tempo. Sem data, a
 * escuta fica antes de todas as que têm dia.
 */
export const momentoDaEscuta = (e: Escuta): string =>
  `${e.data ?? ''} ${e.criadoEm}`

/** Do mais novo ao mais antigo, para datas e instantes em texto. */
export const maisNovoPrimeiro = (a: string, b: string): number =>
  a === b ? 0 : a < b ? 1 : -1

/** Da mais recente à primeira: pela data; no mesmo dia, pela criação. */
export function escutasEmOrdem(escutas: readonly Escuta[]): Escuta[] {
  return [...escutas].sort((a, b) =>
    maisNovoPrimeiro(momentoDaEscuta(a), momentoDaEscuta(b)),
  )
}

export function escutaMaisRecente(
  escutas: readonly Escuta[],
): Escuta | undefined {
  return escutasEmOrdem(escutas)[0]
}

/**
 * Salvar uma escuta põe a nota dela em Sua nota quando ela é a mais recente
 * do disco e tem nota (decisão 0019).
 */
export function escutaAtualizaSuaNota(
  escutasDoDisco: readonly Escuta[],
  salva: Escuta,
): boolean {
  return (
    salva.nota !== undefined &&
    escutaMaisRecente(escutasDoDisco)?.id === salva.id
  )
}

/**
 * Até a primeira reescuta, o disco tem uma nota só: a escuta e Sua nota são a
 * mesma (decisão 0082). Um registro antigo em que as duas já diferem continua
 * com duas.
 */
export function temUmaNotaSo(
  escutasDoDisco: readonly Pick<Escuta, 'nota'>[],
  suaNota: Nota | undefined,
): boolean {
  if (escutasDoDisco.length === 0) return true
  const [{ nota }] = escutasDoDisco
  return escutasDoDisco.length === 1 && (nota === undefined || nota === suaNota)
}

/** A média de Sua nota nos discos do artista, com uma casa; null sem nota. */
export function notaMedia(notas: readonly Nota[]): number | null {
  if (notas.length === 0) return null
  const soma = notas.reduce((total, nota) => total + nota, 0)
  return Math.round((soma / notas.length) * 10) / 10
}

/** A nota escrita com vírgula decimal (DESIGN.md, The Comma Rule): "3,5". */
export function textoDaNota(nota: number): string {
  return nota.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

/** Uma média, sempre com uma casa: "4,0". */
export function textoDaMedia(media: number): string {
  return media.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

/** "3,5 de 5 estrelas", "0 de 5 estrelas" ou "Sem nota": o nome das estrelas. */
export function textoDasEstrelas(nota: Nota | undefined): string {
  return nota === undefined ? 'Sem nota' : `${textoDaNota(nota)} de 5 estrelas`
}

/** O nome de cada situação, como a tela mostra. */
export const NOMES_DAS_SITUACOES: Record<Situacao, string> = {
  'quero-ouvir': 'Quero ouvir',
  ouvindo: 'Ouvindo',
  ouvido: 'Ouvido',
  abandonado: 'Abandonado',
}

/** A nota e a anotação de uma faixa, para o nome acessível do botão. */
export const estadoDaAnotacao = (
  guardada: { nota?: Nota; texto?: string } | undefined,
): string =>
  guardada
    ? [textoDasEstrelas(guardada.nota), guardada.texto && 'com anotação']
        .filter(Boolean)
        .join(', ')
    : 'vazias'
