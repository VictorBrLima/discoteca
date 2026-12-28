// O registro de escuta é um só no app (decisão 0093): o Layout guarda o
// diálogo, e qualquer tela pede para abri-lo. A tela de um disco diz à barra
// do celular como registrar aquele disco.

import { createContext, useContext, useEffect, useEffectEvent } from 'react'
import type { Nota } from '../dados/banco'
import type { EscutaAberta } from './RegistrarEscuta'

/** O que já estava escrito quando a pessoa trocou de disco. */
export interface Rascunho {
  data?: string
  /** Já conhecia o disco e não sabe o dia. */
  semDia?: boolean
  nota?: Nota
  resenha?: string
}

/** A pessoa trocou de disco: o que escreveu e o diálogo a que ainda pode voltar. */
export interface Troca {
  rascunho: Rascunho
  anterior: EscutaAberta
  aoRegistrar?: () => void
}

export interface RegistroDeEscuta {
  /** Abre a escolha do disco. */
  escolherDisco: (troca?: Troca) => void
  /** O Registrar da barra: no disco da tela ou, fora de um, a escolha. */
  registrar: () => void
  /** A tela de um disco diz como registrá-lo; devolve como desdizer. */
  assumir: (registrar: () => void) => () => void
}

export const ContextoDoRegistroDeEscuta =
  createContext<RegistroDeEscuta | null>(null)

/** null fora do Layout. */
export function useRegistroDeEscuta(): RegistroDeEscuta | null {
  return useContext(ContextoDoRegistroDeEscuta)
}

/**
 * Na tela de um disco: o Registrar da barra já abre nele. `pronto` é falso
 * enquanto o disco não chegou.
 */
export function useRegistrarDaTela(registrar: () => void, pronto: boolean) {
  const assumir = useRegistroDeEscuta()?.assumir
  const abrir = useEffectEvent(registrar)
  useEffect(() => {
    if (assumir && pronto) return assumir(() => abrir())
  }, [assumir, pronto])
}
