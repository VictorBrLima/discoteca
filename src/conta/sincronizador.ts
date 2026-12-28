// Quando sincronizar (docs/fase-8.md, F8-2): ao entrar, logo depois de cada
// gravação (com uma espera curta, para juntar as próximas), ao voltar a
// conexão, ao voltar ao app e a cada 5 minutos com ele aberto. Uma rodada por
// vez; um pedido no meio de uma rodada vira mais uma no fim dela. Em segundo
// plano só termina o que a pessoa acabou de gravar: uma aba que o celular para
// no meio de uma rodada segura o banco para as outras (decisão 0107).

import Dexie from 'dexie'
import type { BancoDoUsuario } from '../dados/banco'
import {
  sincronizar,
  type ResumoDaRodada,
  type ServidorDeRegistros,
} from '../dados/sincronizacao'

export type SituacaoDaSincronizacao =
  'sincronizando' | 'em-dia' | 'sem-rede' | 'erro'

export interface EstadoDoSincronizador {
  situacao: SituacaoDaSincronizacao
  /** A última rodada que deu certo. */
  ultimaEm?: Date
  /** O resumo da primeira rodada que deu certo nesta sessão. */
  primeira?: ResumoDaRodada
}

export const ESPERA_DEPOIS_DE_GRAVAR_MS = 2000
export const INTERVALO_MS = 5 * 60 * 1000

/** Lido a cada vez: a conexão muda no meio da rodada. */
const semRede = () => navigator.onLine === false
const escondido = () => document.visibilityState === 'hidden'

export class Sincronizador {
  private estado: EstadoDoSincronizador = { situacao: 'sincronizando' }
  private ouvintes = new Set<() => void>()
  private rodando: Promise<boolean> | null = null
  private outraDepois = false
  private espera: ReturnType<typeof setTimeout> | undefined
  private desligar: Array<() => void> = []
  private parado = false

  private readonly banco: BancoDoUsuario
  private readonly servidor: ServidorDeRegistros
  private readonly conta: string

  constructor(
    banco: BancoDoUsuario,
    servidor: ServidorDeRegistros,
    conta: string,
  ) {
    this.banco = banco
    this.servidor = servidor
    this.conta = conta
  }

  lerEstado = (): EstadoDoSincronizador => this.estado

  ouvir = (avisar: () => void): (() => void) => {
    this.ouvintes.add(avisar)
    return () => this.ouvintes.delete(avisar)
  }

  private mudar(parte: Partial<EstadoDoSincronizador>) {
    this.estado = { ...this.estado, ...parte }
    for (const avisar of this.ouvintes) avisar()
  }

  iniciar(): void {
    this.parado = false
    const prefixo = `idb://${this.banco.name}/`
    const aoGravar = (partes: Record<string, unknown>) => {
      // Escondido, quem gravou foi outra aba, e ela mesma sincroniza.
      if (escondido()) return
      // As gravações da própria rodada também pedem uma: ela não acha nada
      // novo e não grava, e o ciclo para ali.
      if (Object.keys(partes).some((p) => p.startsWith(prefixo)))
        this.pedirLogo()
    }
    Dexie.on('storagemutated', aoGravar)
    const seAVista = () => {
      if (!escondido()) void this.agora()
    }
    window.addEventListener('online', seAVista)
    document.addEventListener('visibilitychange', seAVista)
    const intervalo = setInterval(seAVista, INTERVALO_MS)
    this.desligar.push(
      () => Dexie.on('storagemutated').unsubscribe(aoGravar),
      () => window.removeEventListener('online', seAVista),
      () => document.removeEventListener('visibilitychange', seAVista),
      () => clearInterval(intervalo),
      () => clearTimeout(this.espera),
    )
    void this.agora()
  }

  parar(): void {
    this.parado = true
    for (const desligar of this.desligar.splice(0)) desligar()
  }

  /**
   * Para e espera a rodada em andamento: depois disso, nenhuma rodada grava
   * no banco. Usado antes de limpar o navegador ao sair.
   */
  async encerrar(): Promise<void> {
    this.parar()
    this.outraDepois = false
    await this.rodando?.catch(() => undefined)
  }

  private pedirLogo() {
    clearTimeout(this.espera)
    this.espera = setTimeout(
      () => void this.agora(),
      ESPERA_DEPOIS_DE_GRAVAR_MS,
    )
  }

  /** Uma rodada já; devolve se deu certo. */
  agora(): Promise<boolean> {
    if (this.parado) return Promise.resolve(false)
    if (this.rodando) {
      this.outraDepois = true
      return this.rodando
    }
    this.rodando = this.rodar().finally(() => {
      this.rodando = null
      if (this.outraDepois && !this.parado) {
        this.outraDepois = false
        void this.agora()
      }
    })
    return this.rodando
  }

  /**
   * Uma rodada que começa agora: a que já estava andando pode ter lido o banco
   * antes da última gravação. Usado quando o servidor precisa saber já.
   */
  async rodadaNova(): Promise<boolean> {
    while (this.rodando) await this.rodando
    return this.agora()
  }

  private async rodar(): Promise<boolean> {
    if (semRede()) {
      this.mudar({ situacao: 'sem-rede' })
      return false
    }
    this.mudar({ situacao: 'sincronizando' })
    try {
      const resumo = await sincronizar(this.banco, this.servidor, this.conta)
      this.mudar({
        situacao: 'em-dia',
        ultimaEm: new Date(),
        primeira: this.estado.primeira ?? resumo,
      })
      return true
    } catch {
      this.mudar({
        situacao: semRede() ? 'sem-rede' : 'erro',
      })
      return false
    }
  }
}
