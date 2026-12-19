// Leitura das jornadas (decisão 0021): o próximo disco e o progresso saem da
// lista guardada na jornada com as escutas e as situações de agora, sem rede.
// Nada disso é guardado pronto, então não há o que recalcular ao registrar,
// desfazer, abandonar ou trocar de modo.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  jornada,
  linhaDoTempo,
  totaisDosModos,
  type DiscoDaDiscografia,
  type ItemDaLinha,
  type ProgressoDaJornada,
} from '../dominio/jornada'
import { hojeLocal } from '../dominio/registro'
import type { BancoDoUsuario, Jornada, ModoDaJornada } from './banco'
import { useBanco } from './contextoBanco'

export interface JornadaLida extends ProgressoDaJornada<DiscoDaDiscografia> {
  artistaId: string
  nome: string
  modo: ModoDaJornada
  /** Os discos do modo na linha do tempo, com os ainda não lançados. */
  linha: ItemDaLinha<DiscoDaDiscografia>[]
  /** Quantos discos cada modo tem, pela lista guardada. */
  totais: Record<ModoDaJornada, number>
  /** A última mexida: começo, troca de modo ou escuta registrada. */
  mexidaEm: string
}

async function calcular(
  banco: BancoDoUsuario,
  { artistaId, nome, modo, discos, alteradoEm }: Jornada,
  hoje: string,
): Promise<JornadaLida> {
  const ids = discos.map((d) => d.id)
  const [escutas, itens] = await Promise.all([
    banco.escutas.where('albumId').anyOf(ids).toArray(),
    banco.biblioteca.bulkGet(ids),
  ])
  const entrada = {
    discos,
    modo,
    hoje,
    comEscuta: new Set(escutas.map((e) => e.albumId)),
    abandonados: new Set(
      itens.flatMap((item) =>
        item?.situacao === 'abandonado' ? [item.albumId] : [],
      ),
    ),
  }
  return {
    artistaId,
    nome,
    modo,
    totais: totaisDosModos(discos, hoje),
    mexidaEm: escutas.reduce(
      (maior, e) => (e.criadoEm > maior ? e.criadoEm : maior),
      alteradoEm,
    ),
    linha: linhaDoTempo(entrada),
    ...jornada(entrada),
  }
}

/** A jornada do artista; null quando não há. */
export async function lerJornada(
  banco: BancoDoUsuario,
  artistaId: string,
  hoje: string,
): Promise<JornadaLida | null> {
  const guardada = await banco.jornadas.get(artistaId)
  return guardada ? calcular(banco, guardada, hoje) : null
}

/** Todas as jornadas, a mexida por último primeiro. */
export async function lerJornadas(
  banco: BancoDoUsuario,
  hoje: string,
): Promise<JornadaLida[]> {
  const guardadas = await banco.jornadas.toArray()
  const lidas = await Promise.all(
    guardadas.map((j) => calcular(banco, j, hoje)),
  )
  return lidas.sort((a, b) => b.mexidaEm.localeCompare(a.mexidaEm))
}

/** Ao vivo: undefined enquanto o banco lê, null sem jornada. */
export function useJornada(artistaId: string): JornadaLida | null | undefined {
  const banco = useBanco()
  return useLiveQuery(
    () => lerJornada(banco, artistaId, hojeLocal(new Date())),
    [banco, artistaId],
  )
}

/** Ao vivo: undefined enquanto o banco lê. */
export function useJornadas(): JornadaLida[] | undefined {
  const banco = useBanco()
  return useLiveQuery(() => lerJornadas(banco, hojeLocal(new Date())), [banco])
}
