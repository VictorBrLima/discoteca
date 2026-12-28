// O backup do usuário (fase-1.md, Backup; história 84): um JSON com todas as
// tabelas do banco do usuário e nunca o cache, que mora em outro banco.

import type { MeuComentario } from '../conta/conversa'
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
  /**
   * Os comentários da pessoa, que só existem no servidor (decisão 0068): uma
   * cópia para ela, que a importação não lê.
   */
  comentarios?: MeuComentario[]
}

export interface ArquivoDeBackup {
  /** discoteca-backup-AAAA-MM-DD.json, com o dia local. */
  nome: string
  conteudo: string
  /** ISO 8601; vai para `ultimaExportacao` depois que o arquivo sai. */
  exportadoEm: string
}

/** Lê todas as tabelas numa transação só, para o arquivo sair coerente. */
export async function exportarBackup(
  banco: BancoDoUsuario,
  agora: Date = new Date(),
  comentarios: MeuComentario[] = [],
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
    ...(comentarios.length > 0 && { comentarios }),
  }
  return {
    nome: `discoteca-backup-${hojeLocal(agora)}.json`,
    conteudo: JSON.stringify(backup, null, 2),
    exportadoEm,
  }
}

/** Chamada só depois de mandar baixar: um arquivo que não saiu não conta. */
export async function guardarUltimaExportacao(
  banco: BancoDoUsuario,
  exportadoEm: string,
): Promise<void> {
  await banco.configuracoes.put({
    chave: 'ultimaExportacao',
    valor: exportadoEm,
  })
}

/** O que é deste navegador, e não do usuário: a importação não toca. */
export const DO_NAVEGADOR: readonly string[] = [
  'persistencia',
  'avisoDeArmazenamento',
  'lembreteAdiadoAte',
  // Fase 7: a permissão de notificar e o que já foi avisado são do aparelho.
  'lancamentosAvisados',
  'notificarLancamentos',
  // Fase 8: até onde este navegador já sincronizou, e com qual conta.
  'sincronizacao',
  // Fase 9: a inscrição do push é deste aparelho.
  'pushAtivo',
  // O convite para instalar foi dispensado neste aparelho.
  'conviteParaInstalar',
  // Fase 10: a conexão com o Spotify é deste aparelho (as playlists ligadas
  // às listas, não: playlistsDoSpotify vai com a pessoa).
  'spotifyCurtidas',
  'spotifyListas',
  'spotifyTodasAsListas',
]

/**
 * Troca tudo pelo backup, já conferido, numa transação só: se algo falhar,
 * nada muda. O arquivo importado passa a ser a última exportação, porque é
 * uma cópia do que ficou no banco.
 */
export async function importarBackup(
  banco: BancoDoUsuario,
  { dados, exportadoEm }: Backup,
): Promise<void> {
  // Um backup antigo não pode voltar a mostrar os cinco discos (decisão 0065).
  const ficam = [...DO_NAVEGADOR, 'vitrinePublica']
  await banco.transaction('rw', [...TABELAS], async () => {
    const doNavegador = (
      await banco.configuracoes.bulkGet(ficam as never[])
    ).filter((c) => c !== undefined)
    for (const nome of TABELAS) {
      await banco.table(nome).clear()
      await banco.table(nome).bulkAdd(dados[nome])
    }
    await banco.configuracoes.bulkDelete(ficam as never[])
    await banco.configuracoes.bulkPut([
      ...doNavegador,
      { chave: 'ultimaExportacao', valor: exportadoEm },
    ])
  })
}

/** As tabelas que contam como registro da pessoa, para o lembrete. */
const REGISTROS = [
  'escutas',
  'jornadas',
  'biblioteca',
  'favoritas',
  'listas',
  'itensLista',
  'artistasQueroOuvir',
  'linksSpotify',
  'rankings',
  'trilhas',
  'seguidos',
  'anotacoes',
  'jornadasProprias',
] as const satisfies readonly NomeDaTabela[]

const DIA = 24 * 60 * 60 * 1000
const PRAZO_DO_BACKUP = 30 * DIA
const ADIAMENTO = 7 * DIA

/**
 * O lembrete do Início (história 84): mais de 30 dias desde a última
 * exportação, com registro novo desde então. Quem nunca exportou conta os 30
 * dias do primeiro registro.
 */
export async function lembrarDoBackup(
  banco: BancoDoUsuario,
  agora: Date = new Date(),
): Promise<boolean> {
  const [ultima, adiado, ...tabelas] = await Promise.all([
    banco.configuracoes.get('ultimaExportacao'),
    banco.configuracoes.get('lembreteAdiadoAte'),
    ...REGISTROS.map((nome) => banco.table(nome).toArray()),
  ])
  if (typeof adiado?.valor === 'string' && Date.parse(adiado.valor) > +agora)
    return false
  const registros = tabelas.flat() as {
    criadoEm: string
    alteradoEm?: string
  }[]
  if (registros.length === 0) return false
  const desde =
    typeof ultima?.valor === 'string'
      ? ultima.valor
      : registros.reduce(
          (menor, r) => (r.criadoEm < menor ? r.criadoEm : menor),
          registros[0].criadoEm,
        )
  return (
    +agora - Date.parse(desde) > PRAZO_DO_BACKUP &&
    (!ultima || registros.some((r) => (r.alteradoEm ?? r.criadoEm) > desde))
  )
}

export async function adiarLembrete(
  banco: BancoDoUsuario,
  agora: Date = new Date(),
): Promise<void> {
  await banco.configuracoes.put({
    chave: 'lembreteAdiadoAte',
    valor: new Date(+agora + ADIAMENTO).toISOString(),
  })
}

/** Há algo que uma importação apagaria? */
export async function temRegistros(banco: BancoDoUsuario): Promise<boolean> {
  const [configuracoes, ...totais] = await Promise.all([
    banco.configuracoes
      .where('chave')
      .noneOf([...DO_NAVEGADOR, 'ultimaExportacao'])
      .count(),
    ...TABELAS.filter((nome) => nome !== 'configuracoes').map((nome) =>
      banco.table(nome).count(),
    ),
  ])
  return configuracoes + totais.reduce((soma, n) => soma + n, 0) > 0
}
