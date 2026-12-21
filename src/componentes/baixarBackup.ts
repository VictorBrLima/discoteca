import { exportarBackup, guardarUltimaExportacao } from '../dados/backup'
import type { BancoDoUsuario } from '../dados/banco'
import { baixarArquivo } from './baixarArquivo'

/** Exporta tudo, manda baixar e guarda a data; devolve o nome do arquivo. */
export async function baixarBackup(banco: BancoDoUsuario): Promise<string> {
  const { nome, conteudo, exportadoEm } = await exportarBackup(banco)
  baixarArquivo(nome, conteudo)
  // O arquivo já saiu: falhar em guardar a data não é falhar em exportar.
  await guardarUltimaExportacao(banco, exportadoEm).catch(() => {})
  return nome
}

/** O navegador não diz se o arquivo foi salvo: a pessoa confere. */
export const textoDoBackup = (nome: string) =>
  `Backup gerado: ${nome}. Confira se ele está nos seus downloads.`
