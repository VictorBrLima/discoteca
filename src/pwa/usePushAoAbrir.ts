// Ao abrir o app com a notificação ligada e a conta dentro, renova a
// inscrição do push (Fase 9): o navegador pode trocá-la, e quem ligou a
// notificação na Fase 7 passa a receber pelo servidor sem fazer nada.

import { useEffect } from 'react'
import { useConta } from '../conta/useConta'
import { useBanco } from '../dados/contextoBanco'
import { inscreverNoPush, pushDisponivel } from './push'

export function usePushAoAbrir(): void {
  const banco = useBanco()
  const comunidade = useConta()?.servico.comunidade
  useEffect(() => {
    if (!comunidade || !pushDisponivel()) return
    if (!('Notification' in window) || Notification.permission !== 'granted')
      return
    let cancelado = false
    void (async () => {
      const ligada =
        (await banco.configuracoes.get('notificarLancamentos'))?.valor === true
      if (!ligada || cancelado) return
      const push = await inscreverNoPush(comunidade)
      if (!cancelado)
        await banco.configuracoes.put({ chave: 'pushAtivo', valor: push })
    })().catch(() => undefined)
    return () => {
      cancelado = true
    }
  }, [banco, comunidade])
}
