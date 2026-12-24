import { useSyncExternalStore } from 'react'

/** Se o navegador está com internet (eventos online e offline). */
export function useConectado(): boolean {
  return useSyncExternalStore(
    (ouvinte) => {
      window.addEventListener('online', ouvinte)
      window.addEventListener('offline', ouvinte)
      return () => {
        window.removeEventListener('online', ouvinte)
        window.removeEventListener('offline', ouvinte)
      }
    },
    () => navigator.onLine,
  )
}
