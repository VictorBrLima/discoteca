// Avisos de lançamento (Fase 7, decisão 0036): as leituras das telas. As duas
// configurações são do navegador: a importação de um backup não as troca.

import { useLiveQuery } from 'dexie-react-hooks'
import { marcarVistos, type LancamentosAvisados } from '../dominio/avisos'
import type { BancoDoUsuario } from './banco'
import { useBanco } from './contextoBanco'

export { conferirLancamentos } from './conferirLancamentos'

/** Os avisos guardados; undefined enquanto lê, null sem conferência. */
export function useLancamentosAvisados():
  LancamentosAvisados | null | undefined {
  const banco = useBanco()
  return useLiveQuery(
    async () =>
      ((await banco.configuracoes.get('lancamentosAvisados'))?.valor as
        LancamentosAvisados | undefined) ?? null,
    [banco],
  )
}

/** Marca como vistos os avisos que a pessoa acabou de ver. */
export async function marcarAvisosVistos(
  banco: BancoDoUsuario,
  albuns: readonly string[],
  agora = new Date(),
): Promise<void> {
  await banco.transaction('rw', banco.configuracoes, async () => {
    const atual = (await banco.configuracoes.get('lancamentosAvisados'))
      ?.valor as LancamentosAvisados | undefined
    if (!atual) return
    const marcado = marcarVistos(atual, albuns, agora)
    if (marcado.avisos.every((a, i) => a === atual.avisos[i])) return
    await banco.configuracoes.put({
      chave: 'lancamentosAvisados',
      valor: marcado,
    })
  })
}

/** A pessoa pediu notificação do sistema; undefined enquanto lê. */
export function useNotificacaoLigada(): boolean | undefined {
  const banco = useBanco()
  return useLiveQuery(
    async () =>
      (await banco.configuracoes.get('notificarLancamentos'))?.valor === true,
    [banco],
  )
}

export async function guardarNotificacao(
  banco: BancoDoUsuario,
  ligada: boolean,
): Promise<void> {
  await banco.configuracoes.put({
    chave: 'notificarLancamentos',
    valor: ligada,
  })
}
