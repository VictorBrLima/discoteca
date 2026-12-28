// Correções de mentira (decisão 0063), em memória, com as regras do servidor
// que as telas mostram. As de verdade são testadas em supabase/testes.

import {
  ErroDaCorrecao,
  type CorrecaoNaFila,
  type EuNasCorrecoes,
  type MotivoDoErroNaCorrecao,
  type NovaCorrecao,
  type PessoaDasCorrecoes,
  type PublicacaoDenunciada,
  type ServicoDeCorrecoes,
} from '../../src/conta/correcoes'
import type { CorrecaoAceita } from '../../src/dominio/correcoes'

export class CorrecoesFalsas implements ServicoDeCorrecoes {
  papel: EuNasCorrecoes['papel'] = null
  pediu = false
  /** Aceitas antes do teste, para chegar às cinco. */
  jaAceitas = 0
  todas: CorrecaoNaFila[] = []
  gente: PessoaDasCorrecoes[] = []
  denunciadas: PublicacaoDenunciada[] = []
  respostas: { publicacaoId: string; motivo?: string }[] = []
  fotos = new Map<string, string>()
  /** Faz a próxima ação falhar. */
  falhar?: MotivoDoErroNaCorrecao
  /** Quantas sugestões cabem; a seguinte passa do limite. */
  cabem = Infinity
  /** A leitura das aceitas falha. */
  foraDoAr = false

  private conferir() {
    const motivo = this.falhar
    this.falhar = undefined
    if (motivo) throw new ErroDaCorrecao(motivo)
  }

  private mudar(id: string, mudanca: Partial<CorrecaoNaFila>) {
    this.todas = this.todas.map((c) =>
      c.id === id ? ({ ...c, ...mudanca } as CorrecaoNaFila) : c,
    )
  }

  async aceitas(): Promise<CorrecaoAceita[]> {
    if (this.foraDoAr) throw new ErroDaCorrecao('outro')
    return this.todas.filter((c) => c.estado === 'aceita')
  }

  async eu() {
    const aceitas =
      this.jaAceitas +
      this.todas.filter((c) => c.minha && c.estado === 'aceita').length
    return {
      papel: this.papel,
      aceitas,
      pediu: this.pediu,
      podePedir: this.papel === null && !this.pediu && aceitas >= 5,
      naFila: this.papel
        ? this.todas.filter((c) => c.estado === 'pendente' && !c.minha).length
        : 0,
      pedidos:
        this.papel === 'dono' ? this.gente.filter((p) => p.pedido).length : 0,
      denuncias: this.papel === 'dono' ? this.denunciadas.length : 0,
    }
  }

  async sugerir(nova: NovaCorrecao, foto?: string) {
    this.conferir()
    if (this.todas.length >= this.cabem) throw new ErroDaCorrecao('limite')
    const id = crypto.randomUUID()
    if (foto) this.fotos.set(id, foto)
    this.todas.push({
      ...nova,
      id,
      estado: 'pendente',
      criadaEm: '2026-12-25T12:00:00.000Z',
      minha: true,
      arroba: 'ana',
    })
  }

  async foto(id: string) {
    return this.fotos.get(id) ?? null
  }

  async retirar(id: string) {
    this.conferir()
    this.todas = this.todas.filter((c) => c.id !== id)
  }

  async minhas() {
    return this.todas.filter((c) => c.minha)
  }

  async fila() {
    return this.todas.filter((c) => c.estado === 'pendente')
  }

  async decididas() {
    return this.todas.filter((c) => c.estado !== 'pendente')
  }

  async decidir(id: string, aceitar: boolean, motivo?: string) {
    this.conferir()
    this.mudar(id, {
      estado: aceitar ? 'aceita' : 'recusada',
      motivo,
      decididaEm: '2026-12-25T13:00:00.000Z',
    })
  }

  async desfazer(id: string, motivo: string) {
    this.conferir()
    this.mudar(id, { estado: 'desfeita', motivo })
  }

  async pedirParaSerAdm() {
    this.conferir()
    this.pediu = true
  }

  async pessoas() {
    return [...this.gente]
  }

  async decidirPedido(id: string, aceitar: boolean) {
    this.conferir()
    this.gente = this.gente.flatMap((p) =>
      p.pedido !== id ? [p] : aceitar ? [{ ...p, pedido: undefined }] : [],
    )
  }

  async retirarAdm(pessoaId: string) {
    this.conferir()
    this.gente = this.gente.filter((p) => p.perfil.id !== pessoaId)
  }

  async denuncias() {
    return [...this.denunciadas]
  }

  async decidirDenuncia(publicacaoId: string, motivo?: string) {
    this.conferir()
    this.respostas.push({ publicacaoId, motivo })
    this.denunciadas = this.denunciadas.filter(
      (d) => d.publicacao.id !== publicacaoId,
    )
  }
}
