// A conta da Fase 8 (docs/fase-8.md, decisão 0037), por trás de uma interface:
// o app usa o Supabase, e os testes, uma conta de mentira.

import type { ServidorDeRegistros } from '../dados/sincronizacao'
import type { ServicoDaComunidade } from './comunidade'
import type { ServicoDaConversa } from './conversa'
import type { ServicoDeCorrecoes } from './correcoes'
import type { ServicoDeJornadas } from './jornadas'

export interface Usuario {
  id: string
  email?: string
  /** O nome que o Google deu; ausente no login por e-mail. */
  nome?: string
  /** O endereço da foto do Google. */
  foto?: string
}

/** Por que um pedido da conta falhou, para a tela escolher a mensagem. */
export type MotivoDoErro =
  | 'limite'
  | 'codigo'
  | 'sem-rede'
  /** A rede funciona, mas o servidor não respondeu (ou está pausado). */
  | 'servidor'
  | 'outro'

export class ErroDaConta extends Error {
  readonly motivo: MotivoDoErro
  constructor(motivo: MotivoDoErro, mensagem?: string) {
    super(mensagem ?? motivo)
    this.motivo = motivo
  }
}

export interface ServicoDeConta {
  /** A sessão guardada neste navegador; null sem ninguém dentro. */
  usuarioAtual(): Promise<Usuario | null>
  /** Avisa a cada entrada, saída ou troca de conta; devolve o desligar. */
  aoMudar(avisar: (usuario: Usuario | null) => void): () => void
  /** O erro que voltou do Google ou do link, se o retorno trouxe um. */
  erroDoRetorno(): string | null
  /** Sai da página para o login do Google e volta para cá. */
  entrarComGoogle(): Promise<void>
  /** Manda o e-mail com o link e o código. */
  pedirCodigo(email: string): Promise<void>
  /** Entra com o código do e-mail. */
  confirmarCodigo(email: string, codigo: string): Promise<void>
  sair(): Promise<void>
  /**
   * Apaga os dados no servidor e, no PRD, a conta (decisão 0037). Não sai:
   * quem chama limpa o navegador e depois chama sair().
   */
  apagarConta(): Promise<void>
  /** Os registros da conta, neste ambiente. */
  servidor: ServidorDeRegistros
  /** A comunidade (Fase 9), neste ambiente. */
  comunidade: ServicoDaComunidade
  /** Os comentários por disco (decisão 0068), neste ambiente. */
  conversa: ServicoDaConversa
  /** As correções da comunidade (decisão 0063); as aceitas, sem conta. */
  correcoes: ServicoDeCorrecoes
  /** O link das jornadas próprias (decisão 0107); abrir vale sem conta. */
  jornadas: ServicoDeJornadas
}
