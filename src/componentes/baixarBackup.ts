import { useCallback } from 'react'
import type { MeuComentario } from '../conta/conversa'
import { useConta } from '../conta/useConta'
import { exportarBackup, guardarUltimaExportacao } from '../dados/backup'
import type { BancoDoUsuario } from '../dados/banco'
import { useBanco } from '../dados/contextoBanco'
import { baixarArquivo } from './baixarArquivo'

/** Exporta tudo, manda baixar e guarda a data; devolve o nome do arquivo. */
async function baixarBackup(
  banco: BancoDoUsuario,
  comentarios?: MeuComentario[],
): Promise<string> {
  const { nome, conteudo, exportadoEm } = await exportarBackup(
    banco,
    undefined,
    comentarios,
  )
  baixarArquivo(nome, conteudo)
  // O arquivo já saiu: falhar em guardar a data não é falhar em exportar.
  await guardarUltimaExportacao(banco, exportadoEm).catch(() => {})
  return nome
}

/**
 * Exporta com os comentários da pessoa, que só o servidor tem: sem conexão, o
 * resto sai assim mesmo. Devolve o que dizer a ela; o navegador não conta se
 * o arquivo foi salvo.
 */
export function useBaixarBackup(): () => Promise<string> {
  const banco = useBanco()
  const conversa = useConta()?.servico.conversa
  return useCallback(async () => {
    const comentarios = await conversa?.meus().catch(() => null)
    const nome = await baixarBackup(banco, comentarios ?? undefined)
    const texto = `Backup gerado: ${nome}. Confira se ele está nos seus downloads.`
    return comentarios === null
      ? `${texto} Os seus comentários não entraram: não deu para lê-los agora.`
      : texto
  }, [banco, conversa])
}
