// O link das jornadas criadas pelas pessoas (decisão 0107), por trás de uma
// interface: o app usa o Supabase (supabaseJornadas.ts), e os testes, um
// servidor de mentira.

import type { DadosDaJornada } from '../dominio/jornadasProprias'
import type { MotivoDaDenuncia } from './comunidade'

/**
 * Quem abre o link. 'so-eu' fecha sem perder o endereço: reabrir devolve o
 * mesmo. 'seguidos' são os que a pessoa escolheu seguir, como nas publicações.
 * 'publico' também aparece na busca e na página dos artistas (decisão 0110).
 */
export type QuemAbre = 'so-eu' | 'seguidos' | 'link' | 'publico'

export interface LinkDaJornada {
  codigo: string
  quem: QuemAbre
  /** O motivo de ter saído do ar por uma denúncia: ninguém mais abre. */
  retirada?: string
}

/** Uma jornada para todos, na busca ou na página de um artista. */
export interface JornadaPublica {
  codigo: string
  /** O nome no perfil de quem criou ou, sem ele, o @. */
  autor: string
  /** Sem o texto e os motivos, que ficam para a página dela. */
  jornada: DadosDaJornada
}

export interface JornadaDenunciada {
  codigo: string
  /** De quem criou. */
  arroba: string
  jornada: DadosDaJornada
  motivos: { motivo: MotivoDaDenuncia; detalhe?: string }[]
}

/** A jornada como chega a quem abre o link. */
export interface JornadaRecebida {
  codigo: string
  /** O nome no perfil de quem criou ou, sem ele, o @. */
  autor: string
  /** O perfil, só numa jornada para todos e a quem tem conta. */
  arroba?: string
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
  /** As para todos com um disco do artista, da mais nova; com ou sem conta. */
  doArtista(artistaId: string): Promise<JornadaPublica[]>
  /** As para todos que respondem ao texto; com ou sem conta. */
  buscar(texto: string): Promise<JornadaPublica[]>
  denunciar(
    codigo: string,
    motivo: MotivoDaDenuncia,
    detalhe?: string,
  ): Promise<void>
  /** Só para a pessoa dona, da denúncia mais antiga. */
  denunciadas(): Promise<JornadaDenunciada[]>
  /** `motivo` tira a jornada do ar; sem ele, ela fica. */
  decidir(codigo: string, motivo?: string): Promise<void>
}
