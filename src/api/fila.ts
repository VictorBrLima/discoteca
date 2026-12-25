// Fila de uma fonte com limite de requisições (MusicBrainz e ListenBrainz,
// 1 req/s cada; decisão 0014). Quem vai à rede pede a vez e só chama o
// `fetch` quando ela chega.

export type Prioridade = 'alta' | 'baixa' | 'ociosa'

/** Quem sai primeiro; no empate, quem chegou antes. */
const ORDEM: readonly Prioridade[] = ['alta', 'baixa', 'ociosa']

export interface OpcoesDaVez {
  /**
   * Alta: busca e tela visível. Baixa: o que completa a tela. Ociosa: o que o
   * usuário talvez abra a seguir. Padrão: alta.
   */
  prioridade?: Prioridade
  /** Cancela o pedido se o usuário deixar a tela. */
  signal?: AbortSignal
  /**
   * Pedidos do mesmo grupo se substituem: o novo descarta os que ainda
   * esperam (ex.: `'busca'`, para só o texto mais recente ir à rede).
   */
  grupo?: string
}

interface Pedido {
  prioridade: Prioridade
  grupo?: string
  liberar: () => void
  recusar: (motivo: unknown) => void
}

function descartada(): DOMException {
  return new DOMException(
    'Substituída por um pedido mais recente',
    'AbortError',
  )
}

export class Fila {
  private readonly intervaloMs: number
  private readonly esperando: Pedido[] = []
  /** Momento a partir do qual o próximo pedido pode sair. */
  private proximaVez = 0
  private relogio: ReturnType<typeof setTimeout> | undefined

  constructor(intervaloMs: number) {
    this.intervaloMs = intervaloMs
  }

  /** Resolve quando chega a vez do pedido; rejeita com `AbortError` se ele sair da fila. */
  vez({ prioridade = 'alta', signal, grupo }: OpcoesDaVez = {}): Promise<void> {
    if (signal?.aborted) return Promise.reject(signal.reason)

    if (grupo !== undefined) {
      for (const antigo of this.esperando.filter((p) => p.grupo === grupo)) {
        this.retirar(antigo)
        antigo.recusar(descartada())
      }
    }

    return new Promise((resolver, rejeitar) => {
      const sair = () => {
        this.retirar(pedido)
        rejeitar(signal?.reason)
      }
      const pedido: Pedido = {
        prioridade,
        grupo,
        liberar: () => {
          signal?.removeEventListener('abort', sair)
          resolver()
        },
        recusar: (motivo) => {
          signal?.removeEventListener('abort', sair)
          rejeitar(motivo)
        },
      }
      signal?.addEventListener('abort', sair, { once: true })
      this.esperando.push(pedido)
      this.agendar()
    })
  }

  private retirar(pedido: Pedido) {
    const i = this.esperando.indexOf(pedido)
    if (i >= 0) this.esperando.splice(i, 1)
  }

  private agendar() {
    if (this.relogio !== undefined || this.esperando.length === 0) return
    const espera = Math.max(0, this.proximaVez - Date.now())
    this.relogio = setTimeout(() => {
      this.relogio = undefined
      const prioridade = ORDEM.find((o) =>
        this.esperando.some((p) => p.prioridade === o),
      )
      const pedido = this.esperando.find((p) => p.prioridade === prioridade)
      if (pedido) {
        this.retirar(pedido)
        this.proximaVez = Date.now() + this.intervaloMs
        pedido.liberar()
      }
      this.agendar()
    }, espera)
  }
}
