// Os comentários por disco (decisão 0068), por trás de uma interface: o app
// usa o Supabase (supabaseConversa.ts), e os testes, uma conversa de mentira.

import type { RetratoDeAlbum } from '../dados/banco'
import type { MotivoDaDenuncia, Perfil } from './comunidade'

/** O máximo de caracteres, o mesmo do servidor. */
export const LIMITE_DO_COMENTARIO = 1000

export interface Comentario {
  id: string
  /** Ausentes, os dois, num comentário apagado que já tinha resposta. */
  autor?: Perfil
  texto?: string
  /** ISO 8601. */
  criadoEm: string
  curtidas: number
  curti: boolean
}

/** Um comentário do disco e as respostas, da primeira à última. */
export interface Conversa extends Comentario {
  /** O começo não veio: é antigo demais ou de alguém com bloqueio. */
  semComeco?: true
  respostas: Comentario[]
}

export type AvisoDaConversa = {
  /** ISO 8601. */
  em: string
  albumId: string
  /** O título do disco. */
  titulo: string
} & (
  | {
      /** Curtiram um comentário meu, ou responderam numa conversa minha. */
      tipo: 'curtida' | 'resposta'
      quem: Perfil
      comentarioId: string
      texto: string
    }
  | { tipo: 'retirado'; motivo: string }
)

export interface ComentarioDenunciado {
  id: string
  albumId: string
  titulo: string
  artista: string
  texto: string
  autor: Perfil
  motivos: { motivo: MotivoDaDenuncia; detalhe?: string }[]
}

/** Para o backup: o que eu escrevi, sem o que os outros disseram. */
export interface MeuComentario {
  albumId: string
  titulo: string
  artista: string
  texto: string
  resposta: boolean
  criadoEm: string
}

export class ErroDaConversa extends Error {
  /** 'nao-existe': apagado, tirado do ar ou de alguém com bloqueio. */
  readonly motivo: 'limite' | 'nao-existe' | 'outro'
  constructor(motivo: ErroDaConversa['motivo'], mensagem?: string) {
    super(mensagem ?? motivo)
    this.motivo = motivo
  }
}

export interface ServicoDaConversa {
  /** Da mais nova; null se falta rodar supabase/conversar.sql. */
  doDisco(albumId: string): Promise<Conversa[] | null>
  comentar(
    disco: Pick<RetratoDeAlbum, 'albumId' | 'titulo' | 'artista'>,
    texto: string,
    respostaA?: string,
  ): Promise<void>
  apagar(id: string): Promise<void>
  curtir(id: string, curtir: boolean): Promise<void>
  denunciar(
    id: string,
    motivo: MotivoDaDenuncia,
    detalhe?: string,
  ): Promise<void>
  /** Os 50 últimos, do mais novo. */
  avisos(): Promise<AvisoDaConversa[]>
  meus(): Promise<MeuComentario[]>
  /** Daqui para baixo, só para a pessoa dona. */
  denunciados(): Promise<ComentarioDenunciado[]>
  /** `motivo` tira o comentário do ar; sem ele, ele fica. */
  decidir(id: string, motivo?: string): Promise<void>
}
