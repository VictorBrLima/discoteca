// Leitura das jornadas (decisão 0021): o próximo disco e o progresso saem da
// lista guardada na jornada com as escutas e as situações de agora, sem rede.
// Nada disso é guardado pronto, então não há o que recalcular ao registrar,
// desfazer, abandonar ou trocar de modo.

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { useCaminho } from '../componentes/caminho'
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
  /** A lista guardada inteira, com os discos fora do modo. */
  guardados: readonly DiscoDaDiscografia[]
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
    guardados: discos,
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

/**
 * A jornada que acompanha um disco (decisão 0056). Num disco de vários
 * artistas, vale a de quem o tem na lista do modo; com mais de uma, a do
 * artista de onde o usuário veio e, sem isso, a mexida por último. Fora de
 * todas as listas, a do primeiro do crédito que tenha jornada.
 */
export async function lerJornadaDoDisco(
  banco: BancoDoUsuario,
  albumId: string,
  artistas: readonly string[],
  hoje: string,
  deOndeVeio?: string,
): Promise<JornadaLida | null> {
  // A lista guardada basta para achar o disco: o crédito que já se conhece ao
  // abrir pode ter só um dos artistas (decisão 0055).
  const [doCredito, comODiscoGuardado] = await Promise.all([
    banco.jornadas.bulkGet([...artistas]),
    banco.jornadas
      .filter((j) => j.discos.some((d) => d.id === albumId))
      .toArray(),
  ])
  const guardadas = new Map(
    [...doCredito, ...comODiscoGuardado].flatMap((j) =>
      j ? [[j.artistaId, j]] : [],
    ),
  )
  const lidas = await Promise.all(
    [...guardadas.values()].map((j) => calcular(banco, j, hoje)),
  )
  const comODisco = lidas
    .filter((j) => j.linha.some((item) => item.disco.id === albumId))
    .sort((a, b) => b.mexidaEm.localeCompare(a.mexidaEm))
  const possiveis = comODisco.length > 0 ? comODisco : lidas
  return (
    possiveis.find((j) => j.artistaId === deOndeVeio) ?? possiveis[0] ?? null
  )
}

/**
 * Ao vivo: undefined enquanto o banco lê ou sem o crédito, que ainda não
 * chegou; null sem jornada. A escolhida segue valendo de um disco dela para outro.
 */
export function useJornadaDoDisco(
  albumId: string,
  artistas: readonly string[] | undefined,
): JornadaLida | null | undefined {
  const banco = useBanco()
  const { ultimoArtista } = useCaminho()
  const jornada = useLiveQuery(
    async () =>
      artistas &&
      lerJornadaDoDisco(
        banco,
        albumId,
        artistas,
        hojeLocal(new Date()),
        ultimoArtista.current,
      ),
    [banco, albumId, artistas?.join()],
  )
  const escolhida = jornada?.artistaId
  useEffect(() => {
    if (escolhida) ultimoArtista.current = escolhida
  }, [escolhida, ultimoArtista])
  return jornada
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
