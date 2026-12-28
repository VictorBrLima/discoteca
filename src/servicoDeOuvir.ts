// O último streaming que a pessoa usou (decisão 0086): o botão de escutar vai
// direto a ele. É deste aparelho, como o tema (src/tema.ts), porque cada um tem
// os apps que tem: não entra no backup nem na sincronização.

import { useSyncExternalStore } from 'react'

export const CHAVE_DO_SERVICO = 'discoteca-ouvir'

const ouvintes = new Set<() => void>()
/** O que vale quando o navegador recusa o localStorage: só até recarregar. */
let naMemoria: string | null = null

function servicoLembrado(): string | null {
  try {
    return localStorage.getItem(CHAVE_DO_SERVICO)
  } catch {
    return naMemoria
  }
}

export function lembrarServico(servico: string) {
  naMemoria = servico
  try {
    localStorage.setItem(CHAVE_DO_SERVICO, servico)
  } catch {
    // Sem onde guardar, vale até recarregar.
  }
  ouvintes.forEach((avisar) => avisar())
}

export function useServicoLembrado(): string | null {
  return useSyncExternalStore((avisar) => {
    ouvintes.add(avisar)
    return () => ouvintes.delete(avisar)
  }, servicoLembrado)
}
