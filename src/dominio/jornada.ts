// Jornada por artista (fase-1.md, Regras de domínio; decisões 0009 e 0013):
// situação calculada, discos do modo, progresso e próximo disco. As escutas
// e as situações chegam como conjuntos de IDs de álbum; quem as lê do banco
// é a tela.

import { anoDe, foiLancado, ordenarPorData } from './datas'
import { estaNoModo, type Modo, type TipoDeLancamento } from './tipos'

/** O que fica guardado na Biblioteca; Ouvido nunca é guardado. */
export type SituacaoGuardada = 'quero-ouvir' | 'ouvindo' | 'abandonado'
export type Situacao = SituacaoGuardada | 'ouvido'

export interface DiscoDaDiscografia {
  id: string
  titulo: string
  data?: string | null
  tipo: TipoDeLancamento
}

/** Com escuta, é Ouvido e vence a guardada, inclusive Abandonado. */
export function situacaoDoAlbum(
  guardada: SituacaoGuardada | undefined,
  temEscuta: boolean,
): Situacao | null {
  if (temEscuta) return 'ouvido'
  return guardada ?? null
}

/** Como está cada disco da jornada; o atual é o próximo a ouvir. */
export type EstadoNaJornada = 'ouvido' | 'atual' | 'abandonado' | 'falta'

export interface ProgressoDaJornada<T> {
  /** Os discos que entram no total: do modo, já lançados, em ordem. A linha
   * do tempo, que mostra também os não lançados, é `linhaDoTempo`. */
  contados: T[]
  /** O estado de cada um dos contados, na mesma ordem. */
  estados: EstadoNaJornada[]
  ouvidos: number
  total: number
  proximo: T | null
  /** O que vira o próximo quando este for ouvido ou abandonado. */
  seguinte: T | null
  /** O lugar do próximo na ordem (1 = o primeiro); null sem próximo. */
  posicao: number | null
  /** Os pulados: Abandonados do modo, sem escuta. */
  abandonados: number
}

interface EntradaDaJornada<T> {
  discos: readonly T[]
  modo: Modo
  /** AAAA-MM-DD. */
  hoje: string
  comEscuta: ReadonlySet<string>
  abandonados: ReadonlySet<string>
}

/** Os discos do modo já lançados, em ordem de lançamento. */
export function discosDoModo<T extends DiscoDaDiscografia>(
  discos: readonly T[],
  modo: Modo,
  hoje: string,
): T[] {
  return ordenarPorData(
    discos.filter((d) => estaNoModo(d.tipo, modo) && foiLancado(d.data, hoje)),
  )
}

/**
 * Os discos do modo já lançados, em ordem de lançamento; o progresso
 * (com escuta ÷ total) e o próximo disco: o mais antigo sem escuta e fora
 * da situação Abandonado. Os abandonados continuam no total.
 */
export function jornada<T extends DiscoDaDiscografia>(
  entrada: EntradaDaJornada<T>,
): ProgressoDaJornada<T> {
  const { modo, hoje, comEscuta, abandonados } = entrada

  const contados = discosDoModo(entrada.discos, modo, hoje)

  const semEscuta = contados.filter((d) => !comEscuta.has(d.id))
  const [proximo = null, seguinte = null] = semEscuta.filter(
    (d) => !abandonados.has(d.id),
  )

  const estadoDe = (d: T): EstadoNaJornada => {
    if (comEscuta.has(d.id)) return 'ouvido'
    if (d === proximo) return 'atual'
    return abandonados.has(d.id) ? 'abandonado' : 'falta'
  }

  return {
    contados,
    estados: contados.map(estadoDe),
    ouvidos: contados.length - semEscuta.length,
    total: contados.length,
    proximo,
    seguinte,
    posicao: proximo && contados.indexOf(proximo) + 1,
    abandonados: semEscuta.filter((d) => abandonados.has(d.id)).length,
  }
}

export interface ItemDaLinha<T> {
  disco: T
  /** null sem data. */
  ano: number | null
  estado: EstadoNaJornada | 'nao-lancado'
  /** Só quando há pelo menos um ano sem disco no meio: 1997 → 2000 dá 3. */
  anosAteOProximo: number | null
}

/**
 * A linha do tempo: todos os discos do modo em ordem de lançamento, também os
 * que ainda não saíram, que não contam no progresso nem viram o próximo.
 */
export function linhaDoTempo<T extends DiscoDaDiscografia>(
  entrada: EntradaDaJornada<T>,
): ItemDaLinha<T>[] {
  const { contados, estados } = jornada(entrada)
  const estadoPorId = new Map(contados.map((d, i) => [d.id, estados[i]]))
  const discos = ordenarPorData(
    entrada.discos.filter((d) => estaNoModo(d.tipo, entrada.modo)),
  )
  return discos.map((disco, i) => {
    const ano = anoDe(disco.data)
    const seguinte = anoDe(discos[i + 1]?.data)
    const anos = ano === null || seguinte === null ? 0 : seguinte - ano
    return {
      disco,
      ano,
      estado: estadoPorId.get(disco.id) ?? 'nao-lancado',
      anosAteOProximo: anos > 1 ? anos : null,
    }
  })
}

/** Quantos discos já lançados cada modo tem, para escolher (história 26). */
export function totaisDosModos(
  discos: readonly DiscoDaDiscografia[],
  hoje: string,
): Record<Modo, number> {
  const lancados = discos.filter((d) => foiLancado(d.data, hoje))
  const contar = (modo: Modo) =>
    lancados.filter((d) => estaNoModo(d.tipo, modo)).length
  return {
    essencial: contar('essencial'),
    completo: contar('completo'),
    arqueologo: contar('arqueologo'),
  }
}

/**
 * Os anéis do desenho: um por disco ou, quando passam de `maximo`, um por
 * grupo de discos vizinhos. O grupo do atual é atual, e um grupo é ouvido
 * quando mais da metade dele foi ouvida.
 */
export function agruparSulcos(
  estados: readonly EstadoNaJornada[],
  maximo: number,
): EstadoNaJornada[] {
  if (estados.length <= maximo) return [...estados]
  return Array.from({ length: maximo }, (_, k) => {
    const grupo = estados.slice(
      Math.floor((k * estados.length) / maximo),
      Math.floor(((k + 1) * estados.length) / maximo),
    )
    if (grupo.includes('atual')) return 'atual'
    const ouvidos = grupo.filter((e) => e === 'ouvido').length
    return ouvidos * 2 > grupo.length ? 'ouvido' : 'falta'
  })
}

/**
 * Os estados para os sulcos na página de um disco: o aceso é o disco da
 * página. Fora do modo, fica o da vez.
 */
export function estadosComDisco(
  j: Pick<ProgressoDaJornada<DiscoDaDiscografia>, 'contados' | 'estados'>,
  albumId: string,
): EstadoNaJornada[] {
  const lugar = j.contados.findIndex((d) => d.id === albumId)
  if (lugar < 0) return [...j.estados]
  return j.estados.map((estado, i) => {
    if (i === lugar) return 'atual'
    return estado === 'atual' ? 'falta' : estado
  })
}
