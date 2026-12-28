// O link das jornadas criadas pelas pessoas (decisão 0107), por trás de uma
// interface: o app usa o Supabase (supabaseJornadas.ts), e os testes, um
// servidor de mentira.

import type { DadosDaJornada } from '../dominio/jornadasProprias'

/**
 * Quem abre o link. 'so-eu' fecha sem perder o endereço: reabrir devolve o
 * mesmo. 'seguidos' são os que a pessoa escolheu seguir, como nas publicações.
 */
export type QuemAbre = 'so-eu' | 'seguidos' | 'link'

export interface LinkDaJornada {
  codigo: string
  quem: QuemAbre
}

/** A jornada como chega a quem abre o link. */
export interface JornadaRecebida {
  codigo: string
  /** O nome no perfil de quem criou ou, sem ele, o @. */
  autor: string
  /** O id dela na conta de quem criou, quando é essa pessoa que abre. */
  origem?: string
  /** Quem criou publicou notas de discos da jornada. */
  temNotas: boolean
  jornada: DadosDaJornada
}

/** Por que não deu para compartilhar. */
export type MotivoDaJornada =
  /** Falta rodar o jornadas.sql. */
  'servidor-antigo' | 'outro'

export class ErroDaJornada extends Error {
  readonly motivo: MotivoDaJornada
  constructor(motivo: MotivoDaJornada, mensagem?: string) {
    super(mensagem ?? motivo)
    this.motivo = motivo
  }
}

export interface ServicoDeJornadas {
  /** null: nunca foi compartilhada. */
  link(jornadaId: string): Promise<LinkDaJornada | null>
  /** Pede o perfil e a jornada já no servidor. */
  compartilhar(jornadaId: string, quem: QuemAbre): Promise<LinkDaJornada>
  /**
   * Com ou sem conta. null: não existe ou foi fechada; 'restrita': só para
   * quem o autor segue.
   */
  abrir(codigo: string): Promise<JornadaRecebida | 'restrita' | null>
}
