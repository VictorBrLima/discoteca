// O backup do usuário (fase-1.md, Backup; história 84): um JSON com todas as
// tabelas do banco do usuário e nunca o cache, que mora em outro banco.

import { hojeLocal } from '../dominio/registro'
import { TABELAS, type BancoDoUsuario, type NomeDaTabela } from './banco'

export const FORMATO_DO_BACKUP = 'discoteca-backup'
export const VERSAO_DO_BACKUP = 1

export interface Backup {
  formato: typeof FORMATO_DO_BACKUP
  versao: typeof VERSAO_DO_BACKUP
  /** ISO 8601. */
  exportadoEm: string
  dados: Record<NomeDaTabela, unknown[]>
}

export interface ArquivoDeBackup {
  /** discoteca-backup-AAAA-MM-DD.json, com o dia local. */
  nome: string
  conteudo: string
}

/**
 * Lê todas as tabelas numa transação só, para o arquivo sair coerente, e
 * guarda a hora em `ultimaExportacao`.
 */
export async function exportarBackup(
  banco: BancoDoUsuario,
  agora: Date = new Date(),
): Promise<ArquivoDeBackup> {
  const exportadoEm = agora.toISOString()
  const tabelas = await banco.transaction('r', [...TABELAS], () =>
    Promise.all(TABELAS.map((nome) => banco.table(nome).toArray())),
  )
  const backup: Backup = {
    formato: FORMATO_DO_BACKUP,
    versao: VERSAO_DO_BACKUP,
    exportadoEm,
    dados: Object.fromEntries(
      TABELAS.map((nome, i) => [nome, tabelas[i]]),
    ) as Backup['dados'],
  }
  await banco.configuracoes.put({
    chave: 'ultimaExportacao',
    valor: exportadoEm,
  })
  return {
    nome: `discoteca-backup-${hojeLocal(agora)}.json`,
    conteudo: JSON.stringify(backup, null, 2),
  }
}
