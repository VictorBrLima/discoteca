// Cache persistente das respostas das APIs (decisão 0004), num banco próprio,
// separado do banco do usuário: mudar o cache nunca exige migrar dados do
// usuário, e ele pode ser apagado a qualquer momento. O backup não o exporta.

import Dexie, { type EntityTable } from 'dexie'

export type TipoDeDado =
  | 'busca'
  | 'discografia'
  | 'edicoes'
  | 'faixas'
  | 'artista'
  | 'listenbrainz'
  | 'wikipedia'
  | 'wikidata'
  | 'indice'
  | 'novidades'
  | 'explorar'
  | 'capa'

const DIA = 24 * 60 * 60 * 1000

/** Por quanto tempo cada tipo de dado vale antes de ser atualizado (docs/fase-1.md). */
export const VALIDADE: Record<TipoDeDado, number> = {
  busca: 1 * DIA,
  discografia: 7 * DIA,
  edicoes: 30 * DIA,
  faixas: 30 * DIA,
  artista: 30 * DIA,
  listenbrainz: 7 * DIA,
  wikipedia: 30 * DIA,
  wikidata: 30 * DIA,
  // A versão vai no nome do arquivo: a cópia guardada nunca vence, é trocada.
  indice: Infinity,
  // Em alta e lançamentos mudam com a semana (F1-16, decisão 0032).
  novidades: DIA / 2,
  // As páginas de gênero, de década e o Neste dia (decisão 0067).
  explorar: 7 * DIA,
  // Onde está a capa de um disco (decisão 0077).
  capa: 30 * DIA,
}

interface Resposta {
  /** A URL pedida, que identifica a resposta. */
  chave: string
  tipo: TipoDeDado
  dado: unknown
  /** Quando foi guardada, em milissegundos desde 1970. */
  salvoEm: number
}

export interface Lido<T> {
  dado: T
  /**
   * Passou da validade: o cliente deve atualizar, mas ainda pode servir este
   * dado se a rede falhar. A validade diz quando atualizar, não quando apagar.
   */
  vencido: boolean
  salvoEm: number
}

export class Cache {
  private readonly banco: Dexie & { respostas: EntityTable<Resposta, 'chave'> }

  constructor(nomeDoBanco: string) {
    this.banco = new Dexie(nomeDoBanco) as Dexie & {
      respostas: EntityTable<Resposta, 'chave'>
    }
    this.banco.version(1).stores({ respostas: 'chave' })
  }

  async ler<T>(chave: string): Promise<Lido<T> | undefined> {
    const resposta = await this.banco.respostas.get(chave)
    if (!resposta) return undefined
    return {
      dado: resposta.dado as T,
      vencido: Date.now() - resposta.salvoEm > VALIDADE[resposta.tipo],
      salvoEm: resposta.salvoEm,
    }
  }

  async guardar(chave: string, tipo: TipoDeDado, dado: unknown): Promise<void> {
    await this.banco.respostas.put({ chave, tipo, dado, salvoEm: Date.now() })
  }

  /**
   * Guarda respostas que o servidor da Discoteca buscou em `salvoEm`, com a
   * idade delas; uma cópia mais nova daqui fica (decisão 0077).
   */
  async guardarDoServidor(
    respostas: Record<string, { tipo: TipoDeDado; dado: unknown }>,
    salvoEm: number,
  ): Promise<void> {
    const chaves = Object.keys(respostas)
    const daqui = await this.banco.respostas.bulkGet(chaves)
    await this.banco.respostas.bulkPut(
      chaves
        .filter((_, i) => (daqui[i]?.salvoEm ?? 0) < salvoEm)
        .map((chave) => ({ chave, ...respostas[chave], salvoEm })),
    )
  }

  /** As que existem e estão no prazo, numa leitura só. */
  async lerVarias<T>(chaves: readonly string[]): Promise<Map<string, T>> {
    const respostas = await this.banco.respostas.bulkGet([...chaves])
    return new Map(
      respostas.flatMap((r) =>
        r && Date.now() - r.salvoEm <= VALIDADE[r.tipo]
          ? [[r.chave, r.dado as T] as const]
          : [],
      ),
    )
  }

  /** As chaves guardadas, no prazo ou não, com um destes começos. */
  chavesQueComecamCom(inicios: readonly string[]): Promise<string[]> {
    return this.banco.respostas
      .where('chave')
      .startsWithAnyOf([...inicios])
      .primaryKeys()
  }

  /** A resposta mais recente de um tipo, qualquer que seja a URL. */
  async lerDoTipo<T>(tipo: TipoDeDado): Promise<T | undefined> {
    // Poucas respostas por tipo: percorrer a tabela dispensa um índice
    // novo no esquema (e a migração do banco do cache).
    const respostas = await this.banco.respostas
      .filter((r) => r.tipo === tipo)
      .toArray()
    const maisRecente = respostas.sort((a, b) => b.salvoEm - a.salvoEm)[0]
    return maisRecente?.dado as T | undefined
  }

  /** Apaga as respostas de um tipo, menos a da URL `exceto`. */
  async apagarDoTipo(tipo: TipoDeDado, exceto: string): Promise<void> {
    await this.banco.respostas
      .filter((r) => r.tipo === tipo && r.chave !== exceto)
      .delete()
  }

  async apagarTudo(): Promise<void> {
    await this.banco.respostas.clear()
  }
}
