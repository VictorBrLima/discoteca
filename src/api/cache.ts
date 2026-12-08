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
    }
  }

  async guardar(chave: string, tipo: TipoDeDado, dado: unknown): Promise<void> {
    await this.banco.respostas.put({ chave, tipo, dado, salvoEm: Date.now() })
  }

  async apagarTudo(): Promise<void> {
    await this.banco.respostas.clear()
  }
}
