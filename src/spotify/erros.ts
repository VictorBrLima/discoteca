// Os erros do Spotify (Fase 10), já com a mensagem para a tela.

export type TipoDoErroDoSpotify =
  /** Sem tokens, ou o Spotify não os aceita mais: conectar de novo. */
  | 'sem-sessao'
  /** 403: a conta do Spotify não está entre as liberadas no app. */
  | 'nao-liberada'
  /** 404: a playlist foi apagada no Spotify. */
  | 'sumiu'
  | 'limite'
  | 'fora'
  | 'sem-rede'

const MENSAGENS: Record<TipoDoErroDoSpotify, string> = {
  'sem-sessao': 'A conexão com o Spotify expirou. Conecte de novo.',
  'nao-liberada':
    'O Spotify recusou esta conta. No modo pessoal, só as contas cadastradas no app do Spotify entram.',
  sumiu: 'A playlist não existe mais no Spotify.',
  limite: 'O Spotify pediu uma pausa. Tente de novo em alguns minutos.',
  fora: 'O Spotify não respondeu. Tente de novo em alguns minutos.',
  'sem-rede': 'Sem internet. Tente de novo quando a conexão voltar.',
}

export class ErroDoSpotify extends Error {
  readonly tipo: TipoDoErroDoSpotify
  readonly status?: number

  constructor(tipo: TipoDoErroDoSpotify, status?: number) {
    super(MENSAGENS[tipo])
    this.name = 'ErroDoSpotify'
    this.tipo = tipo
    this.status = status
  }
}
