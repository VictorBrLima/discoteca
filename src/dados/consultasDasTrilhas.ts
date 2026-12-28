// Leitura das trilhas de gênero (Fase 5): o progresso sai das escutas e dos
// discos que o usuário tirou, sem rede e sem nada guardado pronto.

import { useLiveQuery } from 'dexie-react-hooks'
import { useTrilhasCorrigidas } from '../conta/useCorrecoes'
import {
  progressoDaTrilha,
  type ProgressoDaTrilha,
  type Trilha,
} from '../dominio/trilhas'
import type { BancoDoUsuario, TrilhaGuardada } from './banco'
import { useBanco } from './contextoBanco'

export interface TrilhaLida {
  trilha: Trilha
  /** null enquanto a trilha não foi começada. */
  guardada: TrilhaGuardada | null
  progresso: ProgressoDaTrilha
  /** A última mexida: começo, ajuste ou escuta de um disco dela. */
  mexidaEm: string
}

async function lerTrilha(
  banco: BancoDoUsuario,
  trilha: Trilha,
): Promise<TrilhaLida> {
  const ids = trilha.discos.map((d) => d.albumId)
  const [guardada, escutas] = await Promise.all([
    banco.trilhas.get(trilha.id),
    banco.escutas.where('albumId').anyOf(ids).toArray(),
  ])
  return {
    trilha,
    guardada: guardada ?? null,
    mexidaEm: escutas.reduce(
      (maior, e) => (e.criadoEm > maior ? e.criadoEm : maior),
      guardada?.alteradoEm ?? '',
    ),
    progresso: progressoDaTrilha(
      trilha,
      new Set(escutas.map((e) => e.albumId)),
      new Set(guardada?.escondidos ?? []),
    ),
  }
}

/** Ao vivo: undefined enquanto o banco lê. */
export function useTrilhaLida(trilha: Trilha): TrilhaLida | undefined {
  const banco = useBanco()
  const corrigida = useTrilhasCorrigidas(trilha)
  return useLiveQuery(() => lerTrilha(banco, corrigida), [banco, corrigida])
}

/** Todas, as começadas primeiro, na ordem do catálogo. */
export function useTrilhasLidas(
  trilhas: readonly Trilha[],
): TrilhaLida[] | undefined {
  const banco = useBanco()
  const corrigidas = useTrilhasCorrigidas(trilhas)
  return useLiveQuery(async () => {
    const lidas = await Promise.all(corrigidas.map((t) => lerTrilha(banco, t)))
    return lidas.sort(
      (a, b) => Number(b.guardada !== null) - Number(a.guardada !== null),
    )
  }, [banco, corrigidas])
}

/** As começadas, a mexida por último primeiro. */
export const suasTrilhas = (lidas: readonly TrilhaLida[]): TrilhaLida[] =>
  lidas
    .filter((l) => l.guardada !== null)
    .sort((a, b) => b.mexidaEm.localeCompare(a.mexidaEm))
