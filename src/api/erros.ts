// Erro final das chamadas externas (história 89). As novas tentativas já
// foram gastas quando ele chega à tela; ela só escolhe onde mostrar a mensagem.

export type Fonte =
  | 'MusicBrainz'
  | 'Cover Art Archive'
  | 'Wikipedia'
  | 'Wikidata'
  | 'ListenBrainz'
  /** Os discos de quem não os tem no MusicBrainz (decisão 0080). */
  | 'Apple Music'
  /** Arquivos do próprio app, como o índice de busca. */
  | 'Discoteca'

export type TipoErro = 'sem-rede' | 'fora' | 'limite'

/** Em nome da Discoteca: quem lê não sabe das fontes (decisão 0070). */
function mensagem(tipo: TipoErro): string {
  switch (tipo) {
    case 'sem-rede':
      return 'Sem internet. Mostrando o que já estava salvo.'
    case 'fora':
      return 'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.'
    case 'limite':
      return 'Muitos pedidos seguidos. Aguarde alguns segundos.'
  }
}

export class ErroApi extends Error {
  readonly tipo: TipoErro
  readonly fonte: Fonte
  /** Status HTTP da última tentativa; ausente quando a rede falhou. */
  readonly status?: number

  constructor(tipo: TipoErro, fonte: Fonte, status?: number) {
    super(mensagem(tipo))
    this.name = 'ErroApi'
    this.tipo = tipo
    this.fonte = fonte
    this.status = status
  }
}

/**
 * O endereço aberto não é de ninguém: a fonte não tem o id (404) ou ele nem
 * tem a forma de um id, como num link cortado (400). Tentar de novo não adianta.
 */
export const naoExisteNaFonte = (erro: unknown): boolean =>
  erro instanceof ErroApi && (erro.status === 404 || erro.status === 400)

/** Erro de uma resposta HTTP que não deu certo. */
export function erroDaResposta(fonte: Fonte, status: number): ErroApi {
  return new ErroApi(status === 429 ? 'limite' : 'fora', fonte, status)
}

/**
 * Converte o que o `fetch` lançou. Cancelamento (`AbortError`) e erros já
 * convertidos passam adiante como vieram: sair da tela não é falha de API.
 */
export function erroDaFalha(fonte: Fonte, causa: unknown): unknown {
  if (causa instanceof ErroApi) return causa
  if (causa instanceof DOMException && causa.name === 'AbortError') return causa
  if (causa instanceof TypeError) return new ErroApi('sem-rede', fonte)
  return causa
}
