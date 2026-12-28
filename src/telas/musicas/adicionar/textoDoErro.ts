import { ErroApi } from '../../../api'
import { textoDaFalha } from '../../../dados/registro'

/** O texto de uma falha ao pôr na lista: a da fonte já vem em português. */
export const textoDoErro = (falha: unknown) =>
  falha instanceof ErroApi
    ? 'A Discoteca não conseguiu os dados agora. Tente de novo.'
    : textoDaFalha(falha, 'Não deu para mudar a lista. Tente de novo.')
