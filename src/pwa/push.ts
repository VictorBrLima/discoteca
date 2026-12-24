// O push com o app fechado (Fase 9, docs/fase-9.md, decisão 0038): o
// navegador inscreve este aparelho com a chave pública VAPID, e a inscrição
// fica na conta; a Edge Function do servidor confere os lançamentos e envia.
// Sem a chave no build, sem conta ou sem suporte, a Discoteca segue com a
// conferência da Fase 7 (ao abrir e em segundo plano, onde o navegador deixa).

import type { ServicoDaComunidade } from '../conta/comunidade'
import { registroDoApp } from './registrar'

/** A chave pública VAPID do build; vazia, o push fica de fora. */
export function chavePublicaDoPush(): string | undefined {
  const chave = import.meta.env.VITE_VAPID_PUBLICA as string | undefined
  return chave ? chave : undefined
}

/** O navegador e o build permitem o push. */
export function pushDisponivel(): boolean {
  return (
    chavePublicaDoPush() !== undefined &&
    typeof window !== 'undefined' &&
    'PushManager' in window &&
    'serviceWorker' in navigator
  )
}

/** A chave em base64url, como o pushManager pede (bytes). */
export function bytesDaChave(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const completa = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const texto = atob(completa)
  const bytes = new Uint8Array(new ArrayBuffer(texto.length))
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i)
  return bytes
}

/**
 * Inscreve este aparelho e guarda a inscrição na conta. Diz se deu certo;
 * falhar não é erro: a conferência da Fase 7 continua valendo.
 */
export async function inscreverNoPush(
  comunidade: ServicoDaComunidade,
): Promise<boolean> {
  const chave = chavePublicaDoPush()
  if (!chave || !pushDisponivel()) return false
  try {
    const registro = await registroDoApp()
    if (!registro) return false
    const inscricao =
      (await registro.pushManager.getSubscription()) ??
      (await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: bytesDaChave(chave),
      }))
    await comunidade.inscreverPush(inscricao.toJSON())
    return true
  } catch {
    return false
  }
}

/** Cancela a inscrição deste aparelho, no navegador e na conta. */
export async function cancelarOPush(
  comunidade: ServicoDaComunidade | null,
): Promise<void> {
  try {
    const registro = await registroDoApp()
    const inscricao = await registro?.pushManager.getSubscription()
    if (!inscricao) return
    await comunidade?.cancelarPush(inscricao.endpoint).catch(() => undefined)
    await inscricao.unsubscribe()
  } catch {
    // Sem inscrição ou sem service worker, não há o que cancelar.
  }
}
