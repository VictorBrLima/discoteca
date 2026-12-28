// O link das jornadas de mentira (decisão 0107), em memória. As regras de quem
// abre são testadas em supabase/testes/jornadas.sql.

import type {
  JornadaRecebida,
  LinkDaJornada,
  QuemAbre,
  ServicoDeJornadas,
} from '../../src/conta/jornadas'

export class JornadasFalsas implements ServicoDeJornadas {
  /** Por id da jornada, as desta conta. */
  links = new Map<string, LinkDaJornada>()
  /** Por código, as dos outros. */
  recebidas = new Map<string, JornadaRecebida | 'restrita'>()
  /** O próximo pedido falha com isto. */
  falhar: Error | undefined

  private conferir() {
    const erro = this.falhar
    this.falhar = undefined
    if (erro) throw erro
  }

  async link(id: string) {
    this.conferir()
    return this.links.get(id) ?? null
  }

  async compartilhar(id: string, quem: QuemAbre) {
    this.conferir()
    const codigo = this.links.get(id)?.codigo ?? 'c'.repeat(32)
    const link = { codigo, quem }
    this.links.set(id, link)
    return link
  }

  async abrir(codigo: string) {
    this.conferir()
    return this.recebidas.get(codigo) ?? null
  }
}
