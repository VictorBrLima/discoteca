// O que dizer quando uma sugestão não pode ser enviada.

import { ErroDaCorrecao } from '../../conta/correcoes'

/** O primeiro campo com problema e o que dizer dele. */
export class Problema extends Error {
  readonly campo: string
  constructor(campo: string, mensagem: string) {
    super(mensagem)
    this.campo = campo
  }
}

export function textoDoErro(erro: unknown): string {
  switch (erro instanceof ErroDaCorrecao && erro.motivo) {
    case 'limite':
      return 'Você tem 50 sugestões à espera. Aguarde as respostas ou retire alguma em Correções.'
    case 'repetida':
      return 'Você já sugeriu isso, e a sugestão está à espera.'
    case 'invalida':
      return 'A Discoteca não aceitou um dos campos. Confira e tente de novo.'
    default:
      return 'Não deu para enviar. Tente de novo.'
  }
}
