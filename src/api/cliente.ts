// Cliente das APIs (F1-2): toda chamada externa passa por aqui.
// Ordem: cache → servidor da Discoteca (artistas e discos, decisão 0077) →
// fila da fonte (se tiver) → novas tentativas → cache.

import type { Cache, TipoDeDado } from './cache'
import type { Catalogo, PedidoDePacote } from './catalogo'
import { erroDaFalha, ErroApi, type Fonte } from './erros'
import type { Fila, Prioridade } from './fila'
import { comTentativas } from './tentativas'

/** Identificador do app (decisão 0014). */
export const IDENTIFICADOR =
  'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'

export interface Pedido {
  fonte: Fonte
  url: string
  /** Vai como JSON, num POST; faz parte do endereço no cache. */
  corpo?: unknown
  /** Escolhe a validade no cache. */
  tipo: TipoDeDado
  /** Só vale para fontes com fila. Padrão: alta. */
  prioridade?: Prioridade
  /** Pedidos do mesmo grupo se substituem na fila (ex.: `'busca'`). */
  grupo?: string
  signal?: AbortSignal
  /** O artista ou o disco cujo pacote, no servidor, tem esta resposta. */
  pacote?: PedidoDePacote
  /**
   * O que fica da resposta, no cache e para quem pediu. Para respostas muito
   * maiores do que o que a tela mostra.
   */
  resumir?: (resposta: unknown) => unknown
}

/**
 * O corpo da resposta. Um 200 que não é JSON (página de manutenção, proxy, a
 * verificação antirrobô do ListenBrainz) é a fonte fora do ar.
 */
async function lerJson(fonte: Fonte, resposta: Response): Promise<unknown> {
  try {
    return await resposta.json()
  } catch (causa) {
    if (causa instanceof SyntaxError)
      throw new ErroApi('fora', fonte, resposta.status)
    throw erroDaFalha(fonte, causa)
  }
}

export interface Resultado<T> {
  dado: T
  /** O dado passou da validade e a rede falhou: a tela mostra a faixa de aviso. */
  vencido: boolean
  /** Presente quando o dado veio do cache porque a rede falhou. */
  erro?: ErroApi
}

export interface Cliente {
  obter<T>(pedido: Pedido): Promise<Resultado<T>>
}

export interface Dependencias {
  cache: Cache
  /** Fontes com limite de requisições (MusicBrainz e ListenBrainz). */
  filas: Partial<Record<Fonte, Fila>>
  /** O catálogo do servidor; sem ele, o app vai direto à fonte. */
  catalogo?: Pick<Catalogo, 'abrir'>
  /** Espera base das novas tentativas; só os testes mudam. */
  esperaBaseMs?: number
}

/**
 * Como cada fonte identifica o app no navegador (decisão 0014): Wikimedia
 * recebe `Api-User-Agent` e, na API action, `origin=*`; as demais, nada.
 */
function identificar(
  fonte: Fonte,
  url: string,
): { url: string; headers: HeadersInit } {
  if (fonte !== 'Wikipedia' && fonte !== 'Wikidata') return { url, headers: {} }
  const endereco = new URL(url)
  if (endereco.pathname.endsWith('/w/api.php'))
    endereco.searchParams.set('origin', '*')
  return {
    url: endereco.toString(),
    headers: { 'Api-User-Agent': IDENTIFICADOR },
  }
}

export function criarCliente({
  cache,
  filas,
  catalogo,
  esperaBaseMs,
}: Dependencias): Cliente {
  return {
    async obter<T>(pedido: Pedido): Promise<Resultado<T>> {
      const { fonte, url, tipo, prioridade, grupo, signal, resumir } = pedido
      const corpo =
        pedido.corpo === undefined ? undefined : JSON.stringify(pedido.corpo)
      const chave = corpo === undefined ? url : url + '#' + corpo

      const guardado = await cache.ler<T>(chave)
      // Dado no prazo: abre sem ir à rede (história 88).
      if (guardado && !guardado.vencido)
        return { dado: guardado.dado, vencido: false }

      // Sem internet (Fase 7), serve na hora o que estiver guardado, mesmo
      // vencido. Sem nada guardado, tenta a rede assim mesmo: o navigator.onLine
      // às vezes diz "sem internet" com a conexão funcionando.
      if (
        guardado &&
        typeof navigator !== 'undefined' &&
        navigator.onLine === false
      )
        return {
          dado: guardado.dado,
          vencido: true,
          erro: new ErroApi('sem-rede', fonte),
        }

      // O pacote traz também o que a tela vai pedir a seguir: tudo vai para o
      // cache, e as faixas do disco não custam outra ida ao servidor.
      if (catalogo && pedido.pacote) {
        const pacote = await catalogo.abrir(pedido.pacote)
        signal?.throwIfAborted()
        if (pacote) {
          const { respostas, salvoEm } = pacote
          await cache.guardarDoServidor(respostas, salvoEm)
          // A cópia do servidor não é mais nova que a daqui, que venceu: só a
          // fonte atualiza.
          if (
            Object.hasOwn(respostas, chave) &&
            salvoEm > (guardado?.salvoEm ?? 0)
          )
            return { dado: respostas[chave].dado as T, vencido: false }
        }
      }

      const fila = filas[fonte]
      const endereco = identificar(fonte, url)
      const buscar = async () => {
        await fila?.vez({ prioridade, grupo, signal })
        return fetch(endereco.url, {
          signal,
          ...(corpo === undefined
            ? { headers: endereco.headers }
            : {
                method: 'POST',
                body: corpo,
                headers: {
                  ...endereco.headers,
                  'Content-Type': 'application/json',
                },
              }),
        })
      }

      try {
        const resposta = await comTentativas(fonte, buscar, {
          signal,
          esperaBaseMs,
        })
        const lido = await lerJson(fonte, resposta)
        const dado = (resumir ? resumir(lido) : lido) as T
        await cache.guardar(chave, tipo, dado)
        return { dado, vencido: false }
      } catch (erro) {
        // Rede falhou com dado vencido guardado: serve o vencido e avisa.
        // Cancelamento nunca vira aviso.
        if (guardado && erro instanceof ErroApi) {
          return { dado: guardado.dado, vencido: true, erro }
        }
        throw erro
      }
    },
  }
}
