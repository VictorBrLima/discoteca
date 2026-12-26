// Uma conversa de mentira (decisão 0068), em memória, com as regras que as
// telas percebem: as respostas num nível só e o lugar que fica ao apagar.

import type { MotivoDaDenuncia, Perfil } from '../../src/conta/comunidade'
import {
  ErroDaConversa,
  type AvisoDaConversa,
  type ComentarioDenunciado,
  type Conversa,
  type MeuComentario,
  type ServicoDaConversa,
} from '../../src/conta/conversa'

export class ConversaFalsa implements ServicoDaConversa {
  eu: Perfil = { id: 'conta-ana', arroba: 'ana' }
  /** null: antes do conversar.sql. */
  conversas: Conversa[] | null = []
  listaDeAvisos: AvisoDaConversa[] = []
  listaDeDenunciados: ComentarioDenunciado[] = []
  listaDosMeus: MeuComentario[] = []
  denuncias: { id: string; motivo: MotivoDaDenuncia; detalhe?: string }[] = []
  decisoes: { id: string; motivo?: string }[] = []
  /** Faz a próxima ação falhar assim. */
  falhar: ErroDaConversa['motivo'] | undefined

  private async conferir() {
    const motivo = this.falhar
    this.falhar = undefined
    if (motivo) throw new ErroDaConversa(motivo)
  }

  async doDisco() {
    return structuredClone(this.conversas)
  }

  async comentar(_disco: unknown, texto: string, respostaA?: string) {
    await this.conferir()
    const novo = {
      id: `c-${texto}`,
      autor: this.eu,
      texto,
      criadoEm: '2026-12-26T12:00:00.000Z',
      curtidas: 0,
      curti: false,
    }
    if (!respostaA) this.conversas!.unshift({ ...novo, respostas: [] })
    else
      this.conversas!.find(
        (c) =>
          c.id === respostaA || c.respostas.some((r) => r.id === respostaA),
      )!.respostas.push(novo)
  }

  async apagar(id: string) {
    await this.conferir()
    this.conversas = this.conversas!.filter(
      (c) => c.id !== id || c.respostas.length > 0,
    ).map((c) => ({
      ...c,
      ...(c.id === id && { autor: undefined, texto: undefined }),
      respostas: c.respostas.filter((r) => r.id !== id),
    }))
  }

  async curtir(id: string, curti: boolean) {
    await this.conferir()
    for (const c of this.conversas!.flatMap((c) => [c, ...c.respostas]))
      if (c.id === id && c.curti !== curti) {
        c.curti = curti
        c.curtidas += curti ? 1 : -1
      }
  }

  async denunciar(id: string, motivo: MotivoDaDenuncia, detalhe?: string) {
    await this.conferir()
    this.denuncias.push({ id, motivo, detalhe })
  }

  async avisos() {
    return [...this.listaDeAvisos]
  }

  async meus() {
    await this.conferir()
    return [...this.listaDosMeus]
  }

  async denunciados() {
    return [...this.listaDeDenunciados]
  }

  async decidir(id: string, motivo?: string) {
    await this.conferir()
    this.decisoes.push({ id, motivo })
    this.listaDeDenunciados = this.listaDeDenunciados.filter((c) => c.id !== id)
  }
}
