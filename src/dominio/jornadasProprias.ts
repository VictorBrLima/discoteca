// As jornadas criadas pela pessoa (decisão 0089): a ordem dos discos, o próximo
// a ouvir e o que falta para guardar. Funções puras; quem grava é src/dados.

import type {
  DiscoDaJornadaPropria,
  JornadaPropria,
  RetratoDeAlbum,
} from '../dados/banco'
import { contarOsDiscos } from './colecoes'
import { compararDatas, foiLancado } from './datas'
import type { EstadoNaJornada } from './jornada'
import { lancamentoDe } from './registro'
import { compararNomes, emEndereco } from './texto'

/** Em caracteres; os discos, em quantos cabem numa jornada. */
export const LIMITES_DA_JORNADA = {
  nome: 60,
  descricao: 500,
  fraseDaOrdem: 120,
  motivo: 280,
  discos: 100,
} as const

/** Com um disco só, não há caminho. */
export const MINIMO_DE_DISCOS = 2

/** O que a pessoa escreve e escolhe; o resto quem dá é o registro. */
export type DadosDaJornada = Pick<
  JornadaPropria,
  'nome' | 'descricao' | 'discos' | 'ordem' | 'montada' | 'fraseDaOrdem'
>

/** Por lançamento; no empate, pelo título; sem data, no fim. */
export function porLancamento<T extends RetratoDeAlbum>(
  discos: readonly T[],
): T[] {
  return [...discos].sort(
    (a, b) =>
      compararDatas(lancamentoDe(a), lancamentoDe(b)) ||
      compararNomes(a.titulo, b.titulo),
  )
}

type Ordenada = Pick<JornadaPropria, 'discos' | 'ordem'>

/** Os discos na ordem que a jornada mostra. */
export const discosNaOrdem = ({ discos, ordem }: Ordenada) =>
  ordem === 'lancamento' ? porLancamento(discos) : [...discos]

/**
 * Põe o disco ou, se ele já está, tira. O novo entra no ano dele; com uma ordem
 * da pessoa guardada, no fim, para não mexer no que ela montou.
 */
export function alternarDisco(
  { discos, montada }: Pick<JornadaPropria, 'discos' | 'montada'>,
  disco: RetratoDeAlbum,
): DiscoDaJornadaPropria[] {
  if (discos.some((d) => d.albumId === disco.albumId))
    return discos.filter((d) => d.albumId !== disco.albumId)
  const novos = [...discos, disco]
  return montada ? novos : porLancamento(novos)
}

/** Leva o item ao lugar (0 = o primeiro); fora da lista, vale a ponta. */
export function levarAoLugar<T>(
  itens: readonly T[],
  de: number,
  para: number,
): T[] {
  const lugar = Math.max(0, Math.min(itens.length - 1, para))
  return itens.toSpliced(de, 1).toSpliced(lugar, 0, itens[de])
}

export interface ProgressoDaJornadaPropria {
  discos: DiscoDaJornadaPropria[]
  /** O estado de cada disco, na mesma ordem. */
  estados: EstadoNaJornada[]
  ouvidos: number
  total: number
  /** null com tudo ouvido, abandonado ou ainda não lançado. */
  proximo: DiscoDaJornadaPropria | null
  /** O lugar do próximo na ordem (1 = o primeiro). */
  posicao: number | null
}

/**
 * O próximo é o primeiro da ordem sem escuta, fora dos abandonados e dos que
 * ainda não saíram. Todos contam no total, para o número ser o da capa.
 */
export function progressoDaJornadaPropria(
  jornada: Ordenada,
  {
    comEscuta,
    abandonados,
    hoje,
  }: {
    comEscuta: ReadonlySet<string>
    abandonados: ReadonlySet<string>
    /** AAAA-MM-DD. */
    hoje: string
  },
): ProgressoDaJornadaPropria {
  const discos = discosNaOrdem(jornada)
  const lugar = discos.findIndex(
    (d) =>
      !comEscuta.has(d.albumId) &&
      !abandonados.has(d.albumId) &&
      foiLancado(lancamentoDe(d), hoje),
  )
  const estados = discos.map(({ albumId }, i): EstadoNaJornada => {
    if (comEscuta.has(albumId)) return 'ouvido'
    if (i === lugar) return 'atual'
    return abandonados.has(albumId) ? 'abandonado' : 'falta'
  })
  return {
    discos,
    estados,
    ouvidos: estados.filter((e) => e === 'ouvido').length,
    total: discos.length,
    proximo: discos[lugar] ?? null,
    posicao: lugar === -1 ? null : lugar + 1,
  }
}

/** "8 discos, de 1993 a 2019"; num ano só, "2 discos, de 1997". */
export function resumoDosDiscos(discos: readonly RetratoDeAlbum[]): string {
  const anos = discos.flatMap((d) => (d.ano === null ? [] : [d.ano]))
  const quantos = contarOsDiscos(discos.length)
  if (anos.length === 0) return quantos
  const [primeiro, ultimo] = [Math.min(...anos), Math.max(...anos)]
  return primeiro === ultimo
    ? `${quantos}, de ${primeiro}`
    : `${quantos}, de ${primeiro} a ${ultimo}`
}

/**
 * "Ordem escolhida por você: do mais fácil ao mais difícil"; na de outra
 * pessoa, "por quem criou".
 */
export function textoDaOrdem(
  {
    ordem,
    fraseDaOrdem,
    de,
  }: Pick<JornadaPropria, 'ordem' | 'fraseDaOrdem' | 'de'>,
  minha = !de,
): string {
  if (ordem === 'lancamento') return 'Ordem de lançamento'
  const quem = `Ordem escolhida por ${minha ? 'você' : 'quem criou'}`
  return fraseDaOrdem ? `${quem}: ${fraseDaOrdem}` : quem
}

/** "Criada por você" ou "Jornada de Bia". */
export const creditoDaJornada = ({ de }: Pick<JornadaPropria, 'de'>) =>
  de ? `Jornada de ${de.autor}` : 'Criada por você'

/**
 * O endereço de quem recebe (decisão 0107). O nome vai só para o link se ler; quem
 * vale é o código, no fim. Fica na busca do endereço porque `/jornada` é um
 * arquivo do site, com prévia, e o resto do caminho não seria.
 */
export const rotaDoLink = (nome: string, codigo: string) =>
  `/jornada?ver=${[emEndereco(nome), codigo].filter(Boolean).join('-')}`

/** O código no fim do que veio em `ver`; null sem um. */
export const codigoDoLink = (ver: string | null) =>
  /(?:^|-)([0-9a-f]{32})$/.exec(ver ?? '')?.[1] ?? null

/** Conta cada emoji como um. */
const tamanho = (texto: string) => [...texto].length

export type JornadaConferida =
  | { dados: DadosDaJornada }
  /** Em que passo está o problema, e o que dizer. */
  | { onde: 'nome' | 'discos' | 'ordem'; recusa: string }

/** A jornada como será guardada, sem espaços nas pontas, ou por que não serve. */
export function conferirJornada(rascunho: DadosDaJornada): JornadaConferida {
  const L = LIMITES_DA_JORNADA
  const nome = rascunho.nome.trim()
  const descricao = rascunho.descricao?.trim()
  const fraseDaOrdem = rascunho.fraseDaOrdem?.trim()
  if (!nome) return { onde: 'nome', recusa: 'Dê um nome à jornada.' }
  if (tamanho(nome) > L.nome)
    return {
      onde: 'nome',
      recusa: `O nome da jornada tem no máximo ${L.nome} caracteres.`,
    }
  if (tamanho(descricao ?? '') > L.descricao)
    return {
      onde: 'nome',
      recusa: `O texto tem no máximo ${L.descricao} caracteres.`,
    }
  if (rascunho.discos.length < MINIMO_DE_DISCOS)
    return { onde: 'discos', recusa: 'Escolha pelo menos dois discos.' }
  if (rascunho.discos.length > L.discos)
    return {
      onde: 'discos',
      recusa: `Uma jornada tem até ${L.discos} discos.`,
    }
  if (tamanho(fraseDaOrdem ?? '') > L.fraseDaOrdem)
    return {
      onde: 'ordem',
      recusa: `A frase da ordem tem no máximo ${L.fraseDaOrdem} caracteres.`,
    }
  const discos = rascunho.discos.map(({ motivo, ...disco }) => {
    const texto = motivo?.trim()
    return texto ? { ...disco, motivo: texto } : disco
  })
  if (discos.some((d) => 'motivo' in d && tamanho(d.motivo) > L.motivo))
    return {
      onde: 'ordem',
      recusa: `O motivo de cada disco tem no máximo ${L.motivo} caracteres.`,
    }
  return {
    dados: {
      nome,
      ...(descricao && { descricao }),
      discos,
      ordem: rascunho.ordem,
      ...(rascunho.montada && { montada: true }),
      ...(fraseDaOrdem && { fraseDaOrdem }),
    },
  }
}
