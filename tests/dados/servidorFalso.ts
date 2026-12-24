// Um servidor de registros em memória, com as regras de
// supabase/esquema.sql: grava só o mais novo e devolve os recusados como
// ficaram; cada gravação ganha um sincronizado_em maior que o anterior.

import type { ServidorDeRegistros } from '../../src/dados/sincronizacao'
import type { Mudanca, RegistroRemoto } from '../../src/dominio/sincronizacao'

export class ServidorFalso implements ServidorDeRegistros {
  linhas = new Map<string, RegistroRemoto>()
  envios: Mudanca[][] = []
  private relogio = Date.parse('2026-12-24T12:00:00Z')
  /** Faz o próximo pedido falhar. */
  falhar = false

  private proximo(): string {
    this.relogio += 1000
    return new Date(this.relogio).toISOString()
  }

  async enviar(mudancas: Mudanca[]): Promise<RegistroRemoto[]> {
    if (this.falhar) throw new Error('sem rede')
    this.envios.push(mudancas)
    const recusados: RegistroRemoto[] = []
    for (const m of mudancas) {
      const id = `${m.tabela}/${m.chave}`
      const atual = this.linhas.get(id)
      if (atual && Date.parse(m.alterado_em) <= Date.parse(atual.alterado_em)) {
        recusados.push(structuredClone(atual))
        continue
      }
      this.linhas.set(id, {
        ...structuredClone(m),
        dados: m.excluido ? null : structuredClone(m.dados),
        sincronizado_em: this.proximo(),
      })
    }
    return recusados
  }

  async receber(desde: string): Promise<RegistroRemoto[]> {
    if (this.falhar) throw new Error('sem rede')
    return [...this.linhas.values()]
      .filter((l) => l.sincronizado_em! > desde)
      .sort((a, b) => (a.sincronizado_em! < b.sincronizado_em! ? -1 : 1))
      .map((l) => structuredClone(l))
  }
}
