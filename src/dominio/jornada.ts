// Jornada por artista (fase-1.md, Regras de domínio; decisões 0009 e 0013):
// situação calculada, discos do modo, progresso e próximo disco. As escutas
// e as situações chegam como conjuntos de IDs de álbum; quem as lê do banco
// é a tela.

import { foiLancado, ordenarPorData } from './datas'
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

export interface ProgressoDaJornada<T> {
  /** Os discos que entram no total: do modo, já lançados, em ordem. A linha
   * do tempo, que mostra também os não lançados, usa `ordenarPorData`. */
  contados: T[]
  ouvidos: number
  total: number
  proximo: T | null
  /** O lugar do próximo na ordem (1 = o primeiro); null sem próximo. */
  posicao: number | null
  /** Os pulados: Abandonados do modo, sem escuta. */
  abandonados: number
}

/**
 * Os discos do modo já lançados, em ordem de lançamento; o progresso
 * (com escuta ÷ total) e o próximo disco: o mais antigo sem escuta e fora
 * da situação Abandonado. Os abandonados continuam no total.
 */
export function jornada<T extends DiscoDaDiscografia>(entrada: {
  discos: readonly T[]
  modo: Modo
  /** AAAA-MM-DD. */
  hoje: string
  comEscuta: ReadonlySet<string>
  abandonados: ReadonlySet<string>
}): ProgressoDaJornada<T> {
  const { modo, hoje, comEscuta, abandonados } = entrada

  const contados = ordenarPorData(
    entrada.discos.filter(
      (d) => estaNoModo(d.tipo, modo) && foiLancado(d.data, hoje),
    ),
  )

  const semEscuta = contados.filter((d) => !comEscuta.has(d.id))
  const proximo = semEscuta.find((d) => !abandonados.has(d.id)) ?? null

  return {
    contados,
    ouvidos: contados.length - semEscuta.length,
    total: contados.length,
    proximo,
    posicao: proximo && contados.indexOf(proximo) + 1,
    abandonados: semEscuta.filter((d) => abandonados.has(d.id)).length,
  }
}
