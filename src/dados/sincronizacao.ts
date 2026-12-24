// A sincronização do banco do navegador com a conta (Fase 8, docs/fase-8.md,
// decisão 0037). Uma rodada sobe o que mudou aqui desde o espelho, aplica o
// que o servidor recusou por ter uma versão mais nova e desce o que mudou lá
// desde a última rodada. Nenhum caminho de gravação do app precisa saber dela:
// a diferença com o espelho mostra o que é novo, alterado ou apagado.

import {
  idDoEspelho,
  marcaDe,
  mudancasLocais,
  recebimentoDesde,
  type Mudanca,
  type RegistroLocal,
  type RegistroRemoto,
} from '../dominio/sincronizacao'
import { esquecerSpotify } from '../spotify/sessao'
import { DO_NAVEGADOR } from './backup'
import { TABELAS, type BancoDoUsuario, type NomeDaTabela } from './banco'

/** O servidor dos registros, por trás de uma interface: os testes usam outro. */
export interface ServidorDeRegistros {
  /**
   * Grava o que é mais novo que o do servidor e devolve os que ele recusou,
   * na versão que ficou lá.
   */
  enviar(mudancas: Mudanca[]): Promise<RegistroRemoto[]>
  /** Os registros que chegaram ao servidor depois de `desde`, em ordem. */
  receber(desde: string): Promise<RegistroRemoto[]>
}

/** Guardado em `configuracoes.sincronizacao`: é deste navegador. */
export interface EstadoDaSincronizacao {
  /** A conta cujos dados este navegador guarda. */
  conta: string
  /** O `sincronizado_em` mais novo já recebido. */
  recebidoAte?: string
}

export interface ResumoDaRodada {
  enviados: number
  recebidos: number
  /** A primeira rodada deste navegador com esta conta. */
  primeira: boolean
}

/** Quantos registros sobem por pedido. */
const POR_ENVIO = 500

const SINCRONIZADAS = TABELAS
const TODAS = [...TABELAS, 'espelho'] as const

function chaveDe(banco: BancoDoUsuario, tabela: NomeDaTabela): string {
  return banco.table(tabela).schema.primKey.keyPath as string
}

/** Fica fora: o que é do navegador e não da pessoa. */
function sincroniza(tabela: string, dados: unknown): boolean {
  if (tabela !== 'configuracoes') return true
  const chave = (dados as { chave?: unknown } | null)?.chave
  return typeof chave === 'string' && !DO_NAVEGADOR.includes(chave)
}

async function lerEstado(
  banco: BancoDoUsuario,
): Promise<EstadoDaSincronizacao | undefined> {
  const guardado = await banco.configuracoes.get('sincronizacao')
  return guardado?.valor as EstadoDaSincronizacao | undefined
}

/**
 * Apaga o que é da pessoa neste navegador: as tabelas, o espelho e o estado
 * da sincronização. Fica só o que é do aparelho (a persistência e o aviso do
 * armazenamento). Usado ao sair e ao entrar com outra conta.
 */
export async function limparDadosDoNavegador(
  banco: BancoDoUsuario,
): Promise<void> {
  // Primeiro a conexão com o Spotify (Fase 10): uma rodada em curso para de
  // gravar desde já, e uma conexão pela metade não volta para outra conta.
  esquecerSpotify(banco.name)
  await banco.transaction('rw', [...TODAS], async () => {
    const ficam = (
      await banco.configuracoes.bulkGet([
        'persistencia',
        'avisoDeArmazenamento',
      ])
    ).filter((c) => c !== undefined)
    for (const nome of TODAS) await banco.table(nome).clear()
    await banco.configuracoes.bulkPut(ficam)
  })
  await banco.faixasSpotify.clear()
}

/** Lê tudo o que sincroniza, com a chave de cada registro, e o espelho. */
async function lerLocal(banco: BancoDoUsuario) {
  return banco.transaction('r', [...TODAS], async () => {
    const registros: RegistroLocal[] = []
    for (const tabela of SINCRONIZADAS) {
      const chave = chaveDe(banco, tabela)
      for (const dados of await banco.table(tabela).toArray()) {
        if (!sincroniza(tabela, dados)) continue
        registros.push({ tabela, chave: String(dados[chave]), dados })
      }
    }
    const espelho = new Map(
      (await banco.espelho.toArray()).map(({ id, ...no }) => [id, no]),
    )
    return { registros, espelho }
  })
}

/** A marca do registro como está agora no banco; undefined se não existe. */
async function marcaAtual(
  banco: BancoDoUsuario,
  tabela: NomeDaTabela,
  chave: string,
): Promise<string | undefined> {
  const dados = await banco.table(tabela).get(chave)
  return dados === undefined ? undefined : marcaDe(dados)
}

/**
 * Aplica os registros do servidor. Um registro com mudança daqui ainda não
 * enviada fica como está: ele sobe na próxima rodada, e o servidor decide.
 */
async function aplicar(
  banco: BancoDoUsuario,
  remotos: RegistroRemoto[],
): Promise<number> {
  if (remotos.length === 0) return 0
  return banco.transaction('rw', [...TODAS], async () => {
    let aplicados = 0
    for (const remoto of remotos) {
      if (!(SINCRONIZADAS as readonly string[]).includes(remoto.tabela))
        continue
      const tabela = remoto.tabela as NomeDaTabela
      if (!remoto.excluido && !sincroniza(tabela, remoto.dados)) continue
      const id = idDoEspelho(tabela, remoto.chave)
      const espelho = (await banco.espelho.get(id))?.marca
      const atual = await marcaAtual(banco, tabela, remoto.chave)
      if (atual !== espelho) continue
      if (remoto.excluido) {
        if (atual === undefined && espelho === undefined) continue
        await banco.table(tabela).delete(remoto.chave)
        await banco.espelho.delete(id)
      } else {
        const marca = marcaDe(remoto.dados)
        if (marca === atual) continue
        await banco.table(tabela).put(remoto.dados)
        await banco.espelho.put({ id, marca, alterado: remoto.alterado_em })
      }
      aplicados++
    }
    return aplicados
  })
}

/** Depois de subir: o espelho passa a ter o que subiu, se não mudou desde. */
async function guardarEnviados(
  banco: BancoDoUsuario,
  enviados: Mudanca[],
): Promise<void> {
  await banco.transaction('rw', [...TODAS], async () => {
    for (const { tabela, chave, dados, excluido, alterado_em } of enviados) {
      const id = idDoEspelho(tabela, chave)
      const atual = await marcaAtual(banco, tabela as NomeDaTabela, chave)
      if (excluido) {
        if (atual === undefined) await banco.espelho.delete(id)
      } else if (atual === marcaDe(dados)) {
        await banco.espelho.put({ id, marca: atual, alterado: alterado_em })
      }
    }
  })
}

/**
 * Uma rodada completa. Com outra conta guardada neste navegador, apaga os
 * dados dela antes; sem conta guardada (os dados de antes da Fase 8), tudo o
 * que está aqui sobe para a conta, que fica com os dois lados.
 */
export async function sincronizar(
  banco: BancoDoUsuario,
  servidor: ServidorDeRegistros,
  conta: string,
  agora: Date = new Date(),
): Promise<ResumoDaRodada> {
  let estado = await lerEstado(banco)
  if (estado && estado.conta !== conta) {
    await limparDadosDoNavegador(banco)
    estado = undefined
  }
  const primeira = estado === undefined

  const { registros, espelho } = await lerLocal(banco)
  const mudancas = mudancasLocais(registros, espelho, agora.toISOString())
  let recebidos = 0
  for (let i = 0; i < mudancas.length; i += POR_ENVIO) {
    const lote = mudancas.slice(i, i + POR_ENVIO)
    const recusados = await servidor.enviar(lote)
    await guardarEnviados(banco, lote)
    recebidos += await aplicar(banco, recusados)
  }

  const remotos = await servidor.receber(recebimentoDesde(estado?.recebidoAte))
  recebidos += await aplicar(banco, remotos)

  const recebidoAte = remotos.reduce<string | undefined>(
    (maior, r) =>
      r.sincronizado_em && (!maior || r.sincronizado_em > maior)
        ? r.sincronizado_em
        : maior,
    estado?.recebidoAte,
  )
  if (primeira || recebidoAte !== estado?.recebidoAte)
    await banco.configuracoes.put({
      chave: 'sincronizacao',
      valor: { conta, recebidoAte } satisfies EstadoDaSincronizacao,
    })
  return { enviados: mudancas.length, recebidos, primeira }
}
