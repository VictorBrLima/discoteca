import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { ErroDoSpotify } from '../../src/spotify/erros'
import {
  chaveDosTokens,
  concluirConexao,
  configuracaoDoSpotify,
  desafioDe,
  enderecoDeConexao,
  esquecerSpotify,
  lerTokens,
  recolherRetorno,
  tokenDeAcesso,
  type ConfiguracaoDoSpotify,
} from '../../src/spotify/sessao'

const AMBIENTE = ambienteDoModo('qa')
let config: ConfiguracaoDoSpotify

beforeEach(() => {
  config = configuracaoDoSpotify(AMBIENTE, 'cliente-teste')!
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/discoteca/qa/configuracoes')
})
afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

function respostaJson(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Simula a volta do Spotify ao endereço do app. */
async function voltarDoSpotify(busca: Record<string, string>) {
  history.replaceState(null, '', `/discoteca/qa/?${new URLSearchParams(busca)}`)
  recolherRetorno(config, AMBIENTE)
}

describe('configuracaoDoSpotify', () => {
  it('sem Client ID, o Spotify fica de fora', () => {
    expect(configuracaoDoSpotify(AMBIENTE, '')).toBeNull()
    expect(configuracaoDoSpotify(AMBIENTE, undefined)).toBeNull()
  })

  it('volta ao endereço do ambiente e guarda os tokens pelo nome do banco', () => {
    expect(config.retorno).toBe(`${location.origin}/discoteca/qa/`)
    expect(config.chave).toBe(chaveDosTokens('discoteca-qa'))
  })
})

describe('a conexão (PKCE)', () => {
  it('pede só os escopos da fase, com o desafio do verificador', async () => {
    const url = new URL(await enderecoDeConexao(config, '/listas/l1'))
    expect(url.origin + url.pathname).toBe(
      'https://accounts.spotify.com/authorize',
    )
    const p = url.searchParams
    expect(p.get('client_id')).toBe('cliente-teste')
    expect(p.get('redirect_uri')).toBe(config.retorno)
    expect(p.get('code_challenge_method')).toBe('S256')
    expect(p.get('scope')?.split(' ').sort()).toEqual([
      'playlist-modify-private',
      'playlist-read-private',
      'user-library-modify',
      'user-library-read',
    ])
    expect(p.get('state')).toMatch(/^spotify-/)
    const pendente = JSON.parse(
      sessionStorage.getItem(`${config.chave}-pendente`)!,
    )
    expect(p.get('code_challenge')).toBe(await desafioDe(pendente.verificador))
  })

  it('a volta tira o ?code= do endereço antes da conta e troca pelos tokens', async () => {
    const url = new URL(await enderecoDeConexao(config, '/listas/l1'))
    await voltarDoSpotify({
      code: 'codigo',
      state: url.searchParams.get('state')!,
    })
    expect(location.search).toBe('')
    expect(location.pathname).toBe('/discoteca/qa/listas/l1')

    const buscar = vi.fn(async (_: unknown, init?: RequestInit) => {
      const corpo = new URLSearchParams(init?.body as URLSearchParams)
      expect(corpo.get('grant_type')).toBe('authorization_code')
      expect(corpo.get('code')).toBe('codigo')
      expect(corpo.get('code_verifier')).toBeTruthy()
      expect(corpo.has('client_secret')).toBe(false)
      return respostaJson(200, {
        access_token: 'acesso',
        refresh_token: 'renovacao',
        expires_in: 3600,
      })
    })
    expect(await concluirConexao(config, buscar as typeof fetch, () => 0)).toBe(
      'conectado',
    )
    expect(lerTokens(config)).toMatchObject({
      acesso: 'acesso',
      renovacao: 'renovacao',
      venceEm: 3_600_000,
    })
    // Uma volta só vale uma vez.
    expect(await concluirConexao(config, buscar as typeof fetch)).toBeNull()
  })

  it('recusa uma volta com outro state e avisa quem cancelou', async () => {
    await enderecoDeConexao(config, '/configuracoes')
    await voltarDoSpotify({ code: 'codigo', state: 'spotify-outro' })
    const buscar = vi.fn()
    expect(await concluirConexao(config, buscar as typeof fetch)).toBe('erro')
    expect(buscar).not.toHaveBeenCalled()

    await enderecoDeConexao(config, '/configuracoes')
    await voltarDoSpotify({ error: 'access_denied', state: 'spotify-x' })
    expect(await concluirConexao(config, buscar as typeof fetch)).toBe(
      'recusado',
    )
  })

  it('não mexe na volta do login da conta (sem o state do Spotify)', () => {
    history.replaceState(null, '', '/discoteca/qa/?code=da-conta')
    recolherRetorno(config, AMBIENTE)
    expect(location.search).toBe('?code=da-conta')
  })
})

describe('tokenDeAcesso', () => {
  const guardar = (venceEm: number) =>
    localStorage.setItem(
      config.chave,
      JSON.stringify({ acesso: 'velho', renovacao: 'r1', venceEm }),
    )

  it('usa o token guardado enquanto vale', async () => {
    guardar(10 * 60_000)
    const buscar = vi.fn()
    expect(
      await tokenDeAcesso(config, {
        buscar: buscar as typeof fetch,
        agora: () => 0,
      }),
    ).toBe('velho')
    expect(buscar).not.toHaveBeenCalled()
  })

  it('renova perto de vencer, uma vez só, e guarda o refresh token novo', async () => {
    guardar(30_000)
    const buscar = vi.fn(async () =>
      respostaJson(200, {
        access_token: 'novo',
        refresh_token: 'r2',
        expires_in: 3600,
      }),
    )
    const opcoes = { buscar: buscar as typeof fetch, agora: () => 0 }
    const [a, b] = await Promise.all([
      tokenDeAcesso(config, opcoes),
      tokenDeAcesso(config, opcoes),
    ])
    expect([a, b]).toEqual(['novo', 'novo'])
    expect(buscar).toHaveBeenCalledTimes(1)
    expect(lerTokens(config)?.renovacao).toBe('r2')
  })

  it('com invalid_grant (venceu em 6 meses ou foi revogado), esquece a conexão', async () => {
    guardar(0)
    const buscar = vi.fn(async () =>
      respostaJson(400, { error: 'invalid_grant' }),
    )
    await expect(
      tokenDeAcesso(config, { buscar: buscar as typeof fetch, agora: () => 0 }),
    ).rejects.toMatchObject({ tipo: 'sem-sessao' })
    expect(lerTokens(config)).toBeNull()
  })

  it('sem rede, guarda os tokens para depois', async () => {
    guardar(0)
    const buscar = vi.fn(async () => {
      throw new TypeError('rede')
    })
    await expect(
      tokenDeAcesso(config, { buscar: buscar as typeof fetch, agora: () => 0 }),
    ).rejects.toBeInstanceOf(ErroDoSpotify)
    expect(lerTokens(config)).not.toBeNull()
  })
})

describe('renovação em duas abas', () => {
  it('invalid_grant depois de outra aba renovar usa o token dela', async () => {
    localStorage.setItem(
      config.chave,
      JSON.stringify({ acesso: 'velho', renovacao: 'r1', venceEm: 0 }),
    )
    const buscar = vi.fn(async () => {
      // A outra aba renovou enquanto este pedido ia.
      localStorage.setItem(
        config.chave,
        JSON.stringify({ acesso: 'da-outra', renovacao: 'r2', venceEm: 9e12 }),
      )
      return respostaJson(400, { error: 'invalid_grant' })
    })
    expect(
      await tokenDeAcesso(config, {
        buscar: buscar as typeof fetch,
        agora: () => 0,
      }),
    ).toBe('da-outra')
    expect(lerTokens(config)?.renovacao).toBe('r2')
  })
})

describe('sair da conta durante a renovação', () => {
  it('não ressuscita os tokens apagados enquanto o pedido ia', async () => {
    localStorage.setItem(
      config.chave,
      JSON.stringify({ acesso: 'velho', renovacao: 'r1', venceEm: 0 }),
    )
    const buscar = vi.fn(async () => {
      localStorage.removeItem(config.chave) // Saiu da conta.
      return respostaJson(200, {
        access_token: 'novo',
        refresh_token: 'r2',
        expires_in: 3600,
      })
    })
    await expect(
      tokenDeAcesso(config, { buscar: buscar as typeof fetch, agora: () => 0 }),
    ).rejects.toMatchObject({ tipo: 'sem-sessao' })
    expect(lerTokens(config)).toBeNull()
  })
})

describe('a conexão presa à conta da Discoteca', () => {
  it('uma volta pedida por outra conta da Discoteca não vale', async () => {
    const url = new URL(
      await enderecoDeConexao(config, '/configuracoes', 'u-ana'),
    )
    await voltarDoSpotify({ code: 'c', state: url.searchParams.get('state')! })
    const buscar = vi.fn()
    expect(
      await concluirConexao(config, buscar as typeof fetch, undefined, 'u-bia'),
    ).toBe('erro')
    expect(buscar).not.toHaveBeenCalled()
  })

  it('sair esquece os tokens e a conexão pela metade', async () => {
    await enderecoDeConexao(config, '/configuracoes', 'u-ana')
    localStorage.setItem(
      config.chave,
      JSON.stringify({ acesso: 'a', renovacao: 'r', venceEm: 9e12 }),
    )
    esquecerSpotify('discoteca-qa')
    expect(lerTokens(config)).toBeNull()
    expect(sessionStorage.getItem(`${config.chave}-pendente`)).toBeNull()
  })
})

describe('tokens presos à conta e à conexão', () => {
  it('sair durante a troca do código não guarda os tokens', async () => {
    const url = new URL(await enderecoDeConexao(config, '/configuracoes'))
    await voltarDoSpotify({ code: 'c', state: url.searchParams.get('state')! })
    const buscar = vi.fn(async () => {
      esquecerSpotify('discoteca-qa') // Saiu da conta enquanto trocava.
      return respostaJson(200, {
        access_token: 'a',
        refresh_token: 'r',
        expires_in: 3600,
      })
    })
    expect(await concluirConexao(config, buscar as typeof fetch)).toBe('erro')
    expect(lerTokens(config)).toBeNull()
  })

  it('a API de uma conexão não usa os tokens de outra', async () => {
    localStorage.setItem(
      config.chave,
      JSON.stringify({
        acesso: 'a',
        renovacao: 'r',
        venceEm: 9e12,
        conexao: 'nova',
      }),
    )
    await expect(
      tokenDeAcesso(config, { conexao: 'velha', agora: () => 0 }),
    ).rejects.toMatchObject({ tipo: 'sem-sessao' })
    expect(
      await tokenDeAcesso(config, { conexao: 'nova', agora: () => 0 }),
    ).toBe('a')
  })
})
