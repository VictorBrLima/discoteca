// O andamento de "Trazer as Curtidas" (decisão 0042). Com centenas de
// Curtidas, a vinda leva minutos: o estado fica fora da tela, para a pessoa
// sair das Configurações e voltar sem perder o andamento nem o resumo.

import { useCallback, useSyncExternalStore } from 'react'
import type { ApiDoSpotify } from '../spotify/api'
import {
  trazerCurtidas,
  type DependenciasDoSpotify,
  type ResumoDaVinda,
} from './spotify'

export type EstadoDaVinda =
  | { fase: 'parada' }
  | { fase: 'lendo' }
  | { fase: 'conferindo'; feitas: number; total: number }
  | { fase: 'pronta'; resumo: ResumoDaVinda }
  | { fase: 'erro'; erro: unknown }

const PARADA: EstadoDaVinda = { fase: 'parada' }

/** Um por conexão com o Spotify: outra conta não vê o resumo desta. */
const estados = new WeakMap<ApiDoSpotify, EstadoDaVinda>()
const ouvintes = new Set<() => void>()

const estadoDe = (api: ApiDoSpotify | undefined): EstadoDaVinda =>
  (api && estados.get(api)) ?? PARADA

export const emCurso = ({ fase }: EstadoDaVinda): boolean =>
  fase === 'lendo' || fase === 'conferindo'

async function comecar(deps: DependenciasDoSpotify): Promise<void> {
  const mudar = (estado: EstadoDaVinda) => {
    estados.set(deps.api, estado)
    ouvintes.forEach((avisar) => avisar())
  }
  if (emCurso(estadoDe(deps.api))) return
  mudar({ fase: 'lendo' })
  try {
    const resumo = await trazerCurtidas(deps, (feitas, total) =>
      mudar({ fase: 'conferindo', feitas, total }),
    )
    mudar({ fase: 'pronta', resumo })
  } catch (erro) {
    mudar({ fase: 'erro', erro })
  }
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar)
  return () => {
    ouvintes.delete(avisar)
  }
}

export function useVindaDasCurtidas(deps: DependenciasDoSpotify | null) {
  const estado = useSyncExternalStore(assinar, () => estadoDe(deps?.api))
  const trazer = useCallback(() => {
    if (deps) void comecar(deps)
  }, [deps])
  return { estado, trazer }
}
