// O catálogo guardado no servidor da Discoteca (decisão 0077): o que o app
// pergunta depois do navegador e antes da fonte. O navegador só lê e avisa o
// que falta; quem grava é a função atualizar-catalogo (src/api/pacote.ts).

import type { TipoDeDado } from './cache'
import { semInternet } from './conexao'
import { dormir } from './tempo'

/** Tudo de um artista ou de um disco, que o servidor guarda numa linha só. */
export interface PedidoDePacote {
  tipo: 'artista' | 'album'
  id: string
}

export interface RespostaGuardada {
  tipo: TipoDeDado
  dado: unknown
}

/** As respostas das fontes, pela mesma chave do cache do navegador. */
export type Pacote = Record<string, RespostaGuardada>

export interface PacoteAberto {
  respostas: Pacote
  /** Quando o servidor falou com a fonte, em milissegundos desde 1970. */
  salvoEm: number
}

/** Um artista ou disco achado pelo nome. */
export interface NomeDoCatalogo {
  id: string
  nome: string
  /** O crédito, num disco. */
  artista: string | null
  ano: number | null
  pais: string | null
  tipo_do_artista: string | null
  desambiguacao: string | null
}

export interface Catalogo {
  /** O pacote, ou null se não há, demora ou falha. Nunca lança. */
  abrir(pedido: PedidoDePacote): Promise<PacoteAberto | null>
  /**
   * O caminho da capa de cada disco no archive.org; null é "não tem capa", e
   * quem não está no mapa ainda não é conhecido. Nunca lança.
   */
  capas(albuns: readonly string[]): Promise<Map<string, string | null>>
  /**
   * O servidor respondeu que ainda não tem este artista ou disco: ninguém o
   * abriu antes, e a espera é a da fonte. Uma falha não conta. Nunca lança.
   */
  aindaNaoTem(pedido: PedidoDePacote): Promise<boolean>
  /** Pelo nome já normalizado. Nunca lança. */
  buscar(tipo: PedidoDePacote['tipo'], texto: string): Promise<NomeDoCatalogo[]>
}

/** Mais do que isto, a fonte responde primeiro. */
const PACIENCIA_MS = 2500
/** Depois de uma falha, a rede do servidor descansa. */
const DESCANSO_MS = 60_000
/** Os pedidos de uma tela para o mesmo pacote valem um só. */
const REPETIDO_MS = 60_000

export interface OpcoesDoCatalogo {
  url: string
  /** A chave pública do projeto. */
  chave: string
  pacienciaMs?: number
}

export function criarCatalogo({
  url,
  chave,
  pacienciaMs = PACIENCIA_MS,
}: OpcoesDoCatalogo): Catalogo {
  let descansaAte = 0
  const recentes = new Map<
    string,
    { ate: number; pacote: Promise<PacoteAberto | null | undefined> }
  >()

  /** null também é resposta do servidor: undefined diz que ele não respondeu. */
  async function chamar<T>(
    funcao: string,
    corpo: unknown,
  ): Promise<T | null | undefined> {
    // Sem conexão não é falha do servidor: ao voltar, ele não descansa.
    if (semInternet() || Date.now() < descansaAte) return undefined
    const controle = new AbortController()
    const demora = new AbortController()
    try {
      const pedido = fetch(`${url}/rest/v1/rpc/${funcao}`, {
        method: 'POST',
        headers: { apikey: chave, 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
        signal: controle.signal,
      }).then(async (resposta) => {
        if (!resposta.ok) throw new Error(String(resposta.status))
        return (await resposta.json()) as T
      })
      const prazo = dormir(pacienciaMs, demora.signal).then(() => {
        controle.abort()
        throw new Error('demora')
      })
      return await Promise.race([pedido, prazo])
    } catch {
      if (!semInternet()) descansaAte = Date.now() + DESCANSO_MS
      return undefined
    } finally {
      demora.abort()
    }
  }

  /** undefined é "não respondeu"; null, "não tem". */
  function pedir({ tipo, id }: PedidoDePacote) {
    const nome = `${tipo}/${id}`
    const agora = Date.now()
    for (const [antigo, { ate }] of recentes)
      if (ate <= agora) recentes.delete(antigo)
    const recente = recentes.get(nome)
    if (recente) return recente.pacote
    const pacote = chamar<{ respostas: Pacote; atualizado_em: string }>(
      'abrir_catalogo',
      { p_tipo: tipo, p_id: id },
    ).then(
      (r) =>
        r && {
          respostas: r.respostas,
          salvoEm: Date.parse(r.atualizado_em),
        },
    )
    // O que não se perguntou por falta de conexão se pergunta quando ela volta.
    if (semInternet()) return pacote
    recentes.set(nome, { ate: agora + REPETIDO_MS, pacote })
    return pacote
  }

  return {
    abrir: async (pedido) => (await pedir(pedido)) ?? null,
    aindaNaoTem: async (pedido) => (await pedir(pedido)) === null,
    async capas(albuns) {
      const lidas = await chamar<Record<string, string | null>>(
        'capas_do_catalogo',
        { p_ids: albuns },
      )
      return new Map(Object.entries(lidas ?? {}))
    },
    async buscar(tipo, texto) {
      return (
        (await chamar<NomeDoCatalogo[]>('buscar_no_catalogo', {
          p_tipo: tipo,
          p_texto: texto,
        })) ?? []
      )
    },
  }
}
