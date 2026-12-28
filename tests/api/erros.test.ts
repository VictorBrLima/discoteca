import { describe, expect, it } from 'vitest'
import { ErroApi, erroDaFalha, erroDaResposta } from '../../src/api/erros'

describe('ErroApi', () => {
  it('traz a mensagem de cada tipo em português (história 89)', () => {
    expect(new ErroApi('sem-rede', 'MusicBrainz').message).toBe(
      'Sem internet. Mostrando o que já estava salvo.',
    )
    expect(new ErroApi('fora', 'Wikipedia').message).toBe(
      'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.',
    )
    expect(new ErroApi('limite', 'MusicBrainz').message).toBe(
      'Muitos pedidos seguidos. Aguarde alguns segundos.',
    )
  })

  it('guarda o tipo, a fonte e o status para as telas decidirem', () => {
    const erro = new ErroApi('fora', 'ListenBrainz', 502)
    expect(erro).toBeInstanceOf(Error)
    expect(erro.tipo).toBe('fora')
    expect(erro.fonte).toBe('ListenBrainz')
    expect(erro.status).toBe(502)
  })
})

describe('erroDaResposta', () => {
  it('429 é limite de consultas', () => {
    expect(erroDaResposta('ListenBrainz', 429).tipo).toBe('limite')
  })

  it('503 e outros 5xx são fonte fora do ar', () => {
    // O MusicBrainz também responde 503 ao limite, mas a fila já respeita
    // 1 req/s: um 503 que sobra às novas tentativas é servidor ocupado.
    expect(erroDaResposta('MusicBrainz', 503).tipo).toBe('fora')
    expect(erroDaResposta('MusicBrainz', 500).tipo).toBe('fora')
  })
})

describe('erroDaFalha', () => {
  it('falha de rede do fetch vira sem-rede', () => {
    const erro = erroDaFalha('MusicBrainz', new TypeError('Failed to fetch'))
    expect(erro).toBeInstanceOf(ErroApi)
    expect((erro as ErroApi).tipo).toBe('sem-rede')
  })

  it('cancelamento não é erro de API: passa adiante como veio', () => {
    const cancelado = new DOMException('Saiu da tela', 'AbortError')
    expect(erroDaFalha('MusicBrainz', cancelado)).toBe(cancelado)
  })

  it('um ErroApi já pronto passa adiante como veio', () => {
    const pronto = new ErroApi('limite', 'MusicBrainz', 429)
    expect(erroDaFalha('MusicBrainz', pronto)).toBe(pronto)
  })
})
