// A conferência em segundo plano (Periodic Background Sync): só o Chrome com o
// app instalado deixa, e decide sozinho quando rodar. Nos outros navegadores,
// a conferência acontece ao abrir o app (useConferenciaAoAbrir).

import { registroDoApp } from './registrar'

/** A mesma etiqueta do service worker (src/sw.ts). */
const CONFERENCIA = 'lancamentos'
const DOZE_HORAS = 12 * 60 * 60 * 1000

interface ConferenciaPeriodica {
  register: (tag: string, opcoes: { minInterval: number }) => Promise<void>
  unregister: (tag: string) => Promise<void>
}

async function conferencia(): Promise<ConferenciaPeriodica | undefined> {
  const registro = (await registroDoApp()) as
    | (ServiceWorkerRegistration & { periodicSync?: ConferenciaPeriodica })
    | undefined
  return registro?.periodicSync
}

/** Pede a conferência periódica; diz se o navegador aceitou. */
export async function ligarConferenciaPeriodica(): Promise<boolean> {
  try {
    const periodica = await conferencia()
    if (!periodica) return false
    const permissao = await navigator.permissions.query({
      name: 'periodic-background-sync' as PermissionName,
    })
    if (permissao.state !== 'granted') return false
    await periodica.register(CONFERENCIA, { minInterval: DOZE_HORAS })
    return true
  } catch {
    return false
  }
}

export async function desligarConferenciaPeriodica(): Promise<void> {
  try {
    await (await conferencia())?.unregister(CONFERENCIA)
  } catch {
    // Sem a conferência registrada, não há o que desligar.
  }
}
