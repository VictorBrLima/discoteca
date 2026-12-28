// As correções da comunidade (decisão 0063), por trás de uma interface: o app
// usa o Supabase (supabaseCorrecoes.ts), e os testes, correções de mentira.

import type { Correcao, CorrecaoAceita } from '../dominio/correcoes'
import type { MotivoDaDenuncia, Perfil, Publicacao } from './comunidade'

export type EstadoDaCorrecao = 'pendente' | 'aceita' | 'recusada' | 'desfeita'

export type NovaCorrecao = Correcao & {
  /** O disco ou, num campo `artista_*`, o artista. */
  albumId: string
  /** De quem são as informações, ao completar um artista (decisão 0088). */
  artistaId?: string
  retrato: { titulo: string; artista: string }
  /**
   * O link que mostra que está certo; na crítica, é o dela. Vazio na foto de
   * quem a tirou, que vale pela declaração.
   */
  prova: string
  comentario?: string
}

export type MinhaCorrecao = NovaCorrecao & {
  id: string
  estado: EstadoDaCorrecao
  /** Por que foi recusada ou desfeita. */
  motivo?: string
  /** ISO 8601. */
  criadaEm: string
  decididaEm?: string
}

export type CorrecaoNaFila = MinhaCorrecao & {
  minha: boolean
  arroba?: string
  decididaPor?: string
}

export interface EuNasCorrecoes {
  papel: 'dono' | 'adm' | null
  aceitas: number
  pediu: boolean
  podePedir: boolean
  /** O que espera por mim; zero para quem não tem o papel. */
  naFila: number
  pedidos: number
  denuncias: number
}

export interface PessoaDasCorrecoes {
  perfil: Perfil
  /** O id do pedido; ausente para quem já é adm. */
  pedido?: string
  desde: string
  aceitas: number
  recusadas: number
  desfeitas: number
}

export interface PublicacaoDenunciada {
  publicacao: Publicacao
  motivos: { motivo: MotivoDaDenuncia; detalhe?: string }[]
}

export type MotivoDoErroNaCorrecao =
  'limite' | 'repetida' | 'invalida' | 'ja-decidida' | 'sem-permissao' | 'outro'

export class ErroDaCorrecao extends Error {
  readonly motivo: MotivoDoErroNaCorrecao
  constructor(motivo: MotivoDoErroNaCorrecao, mensagem?: string) {
    super(mensagem ?? motivo)
    this.motivo = motivo
  }
}

/** Quantas aceitas para pedir o papel (a mesma conta do servidor). */
export const ACEITAS_PARA_SER_ADM = 5

export interface ServicoDeCorrecoes {
  /** Todas as que valem agora; também sem conta. */
  aceitas(): Promise<CorrecaoAceita[]>
  eu(): Promise<EuNasCorrecoes>
  /** `foto`: o JPEG em base64, só em `artista_foto`. */
  sugerir(correcao: NovaCorrecao, foto?: string): Promise<void>
  /** O JPEG em base64; null se ela saiu ou não é para esta pessoa. */
  foto(id: string): Promise<string | null>
  retirar(id: string): Promise<void>
  /** Da mais nova. */
  minhas(): Promise<MinhaCorrecao[]>
  /** As que esperam, da mais antiga; só para adms. */
  fila(): Promise<CorrecaoNaFila[]>
  /** As 50 últimas aceitas, recusadas e desfeitas; só para adms. */
  decididas(): Promise<CorrecaoNaFila[]>
  decidir(id: string, aceitar: boolean, motivo?: string): Promise<void>
  desfazer(id: string, motivo: string): Promise<void>
  pedirParaSerAdm(): Promise<void>
  /** Os pedidos e os adms; daqui para baixo, só para a pessoa dona. */
  pessoas(): Promise<PessoaDasCorrecoes[]>
  decidirPedido(id: string, aceitar: boolean): Promise<void>
  retirarAdm(pessoaId: string): Promise<void>
  denuncias(): Promise<PublicacaoDenunciada[]>
  /** `motivo` tira a publicação do ar; sem ele, ela fica. */
  decidirDenuncia(publicacaoId: string, motivo?: string): Promise<void>
}
