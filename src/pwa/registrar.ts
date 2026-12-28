// O app instalável (Fase 7, decisão 0036): registra o service worker e guarda,
// para as telas, a versão nova à espera, o pedido de instalação do navegador
// e o registro, que a notificação e a conferência periódica usam.

import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

/** O evento que o Chrome dispara quando o app pode ser instalado. */
export interface PedidoDeInstalacao extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface Estado {
  versaoNova: boolean
  instalacao?: PedidoDeInstalacao
  instalado: boolean
}

let estado: Estado = { versaoNova: false, instalado: false }
let atualizar: ((recarregar?: boolean) => Promise<void>) | undefined
const ouvintes = new Set<() => void>()

function mudar(parte: Partial<Estado>) {
  estado = { ...estado, ...parte }
  for (const ouvinte of ouvintes) ouvinte()
}

/** Chamado uma vez, no main.tsx. Fora da build publicada, não faz nada. */
export function registrarApp(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  atualizar = registerSW({
    onNeedRefresh: () => mudar({ versaoNova: true }),
  })
  mudar({
    instalado: window.matchMedia('(display-mode: standalone)').matches,
  })
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault()
    mudar({ instalacao: evento as PedidoDeInstalacao })
  })
  window.addEventListener('appinstalled', () =>
    mudar({ instalacao: undefined, instalado: true }),
  )
}

/** Troca para a versão nova e recarrega a página. */
export async function atualizarApp(): Promise<void> {
  await atualizar?.(true)
}

/** Abre o pedido de instalação do navegador; diz se a pessoa aceitou. */
export async function instalarApp(): Promise<boolean> {
  const pedido = estado.instalacao
  if (!pedido) return false
  await pedido.prompt()
  const { outcome } = await pedido.userChoice
  const instalado = outcome === 'accepted'
  mudar({ instalacao: undefined, instalado })
  return instalado
}

export function useApp(): Estado {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte)
      return () => ouvintes.delete(ouvinte)
    },
    () => estado,
  )
}

/** O registro do service worker; undefined fora da build publicada. */
export async function registroDoApp(): Promise<
  ServiceWorkerRegistration | undefined
> {
  if (!('serviceWorker' in navigator)) return undefined
  return navigator.serviceWorker.getRegistration()
}
