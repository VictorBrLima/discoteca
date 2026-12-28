import { useSyncExternalStore } from 'react'

/** A mesma conta do `max-[760px]` do Tailwind, que não inclui os 760. */
export const CELULAR = '(width < 760px)'

const assinar = (avisar: () => void) => {
  const consulta = window.matchMedia?.(CELULAR)
  consulta?.addEventListener('change', avisar)
  return () => consulta?.removeEventListener('change', avisar)
}

/**
 * Se a navegação é a do celular (decisão 0093). Só para o que muda de
 * conteúdo; o que muda de aparência fica no CSS.
 */
export const useCelular = (): boolean =>
  useSyncExternalStore(
    assinar,
    () => window.matchMedia?.(CELULAR).matches ?? false,
  )
