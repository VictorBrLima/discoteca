// O link das jornadas de mentira (decisão 0107), em memória. As regras de quem
// abre são testadas em supabase/testes/jornadas.sql.

import type { MotivoDaDenuncia } from '../../src/conta/comunidade'
import type {
  JornadaDenunciada,
  JornadaPublica,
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
  /** As para todos, dos outros. */
  publicas: JornadaPublica[] = []
  aDecidir: JornadaDenunciada[] = []
  denuncias: [string, MotivoDaDenuncia, string | undefined][] = []
  decisoes: [string, string | undefined][] = []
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

  async doArtista(id: string) {
    this.conferir()
    return this.publicas.filter((p) =>
      p.jornada.discos.some((d) => d.artistaId === id),
    )
  }

  async buscar(texto: string) {
    this.conferir()
    return this.publicas.filter((p) =>
      p.jornada.nome.toLowerCase().includes(texto),
    )
  }

  async denunciar(codigo: string, motivo: MotivoDaDenuncia, detalhe?: string) {
    this.conferir()
    this.denuncias.push([codigo, motivo, detalhe])
  }

  async denunciadas() {
    this.conferir()
    return this.aDecidir
  }

  async decidir(codigo: string, motivo?: string) {
    this.conferir()
    this.decisoes.push([codigo, motivo])
    this.aDecidir = this.aDecidir.filter((d) => d.codigo !== codigo)
  }
}
