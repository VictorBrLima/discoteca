// A conexão com o Spotify (Fase 10, decisão 0039): Authorization Code com
// PKCE, toda no navegador, sem segredo. O Spotify volta ao mesmo endereço do
// app com ?code=, como o login da conta: o retorno é recolhido antes de a
// conta ler o endereço (main.tsx), pelo `state` que começa com "spotify-".
// Os tokens ficam neste navegador (localStorage), nunca no servidor.

import type { Ambiente } from '../ambiente'
import { enderecoDaRota } from '../enderecos'
import { ErroDoSpotify } from './erros'

const AUTORIZAR = 'https://accounts.spotify.com/authorize'
const TOKEN = 'https://accounts.spotify.com/api/token'
const PREFIXO_DO_ESTADO = 'spotify-'

/** Curtidas (ler e gravar) e playlists privadas; nada além disso. */
export const ESCOPOS = [
  'user-library-read',
  'user-library-modify',
  'playlist-read-private',
  'playlist-modify-private',
].join(' ')

export interface ConfiguracaoDoSpotify {
  clientId: string
  /** O endereço do app neste ambiente, cadastrado no painel do Spotify. */
  retorno: string
  /** Onde ficam os tokens: um por ambiente, como a sessão da conta. */
  chave: string
}

export interface Tokens {
  acesso: string
  renovacao: string
  /** Em milissegundos desde 1970. */
  venceEm: number
  /** Muda a cada conexão: uma rodada da conexão anterior para. */
  conexao?: string
  /** A conta da Discoteca que conectou: outra não usa estes tokens. */
  usuario?: string
}

interface Pendente {
  verificador: string
  estado: string
  /** A rota de onde a conexão saiu (`/configuracoes/conexoes`). */
  volta: string
  /** A conta da Discoteca que pediu: a volta só vale para ela. */
  usuario: string
}

interface Retorno {
  code: string | null
  error: string | null
  state: string | null
}

/**
 * Um por ambiente, pelo nome do banco: sair da conta limpa o banco e, com
 * ele, a conexão (limparDadosDoNavegador).
 */
export const chaveDosTokens = (nomeDoBanco: string) => `${nomeDoBanco}-spotify`

/** Apaga a conexão e qualquer conexão pela metade (sair da conta). */
export function esquecerSpotify(nomeDoBanco: string): void {
  const chave = chaveDosTokens(nomeDoBanco)
  localStorage.removeItem(chave)
  sessionStorage.removeItem(`${chave}-pendente`)
  sessionStorage.removeItem(`${chave}-retorno`)
}

/** Sem o Client ID no build, a Fase 10 fica escondida. */
export function configuracaoDoSpotify(
  ambiente: Ambiente,
  clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined,
): ConfiguracaoDoSpotify | null {
  if (!clientId) return null
  return {
    clientId,
    retorno: `${location.origin}${ambiente.base}`,
    chave: chaveDosTokens(ambiente.bancoUsuario),
  }
}

const chaveDoPendente = (c: ConfiguracaoDoSpotify) => `${c.chave}-pendente`
const chaveDoRetorno = (c: ConfiguracaoDoSpotify) => `${c.chave}-retorno`

function base64url(bytes: Uint8Array): string {
  let texto = ''
  for (const b of bytes) texto += String.fromCharCode(b)
  return btoa(texto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function aleatorio(tamanho: number): string {
  return base64url(crypto.getRandomValues(new Uint8Array(tamanho)))
}

export async function desafioDe(verificador: string): Promise<string> {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verificador),
  )
  return base64url(new Uint8Array(hash))
}

/** O endereço da autorização; guarda o verificador para a volta. */
export async function enderecoDeConexao(
  config: ConfiguracaoDoSpotify,
  volta: string,
  usuario = '',
): Promise<string> {
  const pendente: Pendente = {
    verificador: aleatorio(48),
    estado: PREFIXO_DO_ESTADO + aleatorio(16),
    volta,
    usuario,
  }
  sessionStorage.setItem(chaveDoPendente(config), JSON.stringify(pendente))
  const busca = new URLSearchParams({
    client_id: config.clientId,
    response_type: 'code',
    redirect_uri: config.retorno,
    code_challenge_method: 'S256',
    code_challenge: await desafioDe(pendente.verificador),
    state: pendente.estado,
    scope: ESCOPOS,
  })
  return `${AUTORIZAR}?${busca}`
}

/**
 * Recolhe a volta do Spotify antes de a conta ler o endereço, e devolve o
 * app à rota de onde saiu. Síncrono: roda antes de tudo, em main.tsx.
 */
export function recolherRetorno(
  config: ConfiguracaoDoSpotify | null,
  ambiente: Ambiente,
): void {
  if (!config) return
  const busca = new URLSearchParams(location.search)
  const state = busca.get('state')
  if (!state?.startsWith(PREFIXO_DO_ESTADO)) return
  const retorno: Retorno = {
    code: busca.get('code'),
    error: busca.get('error'),
    state,
  }
  sessionStorage.setItem(chaveDoRetorno(config), JSON.stringify(retorno))
  const pendente = lerJson<Pendente>(
    sessionStorage.getItem(chaveDoPendente(config)),
  )
  history.replaceState(
    history.state,
    '',
    enderecoDaRota(ambiente, pendente?.volta ?? '/configuracoes/conexoes'),
  )
}

function lerJson<T>(texto: string | null): T | null {
  if (!texto) return null
  try {
    return JSON.parse(texto) as T
  } catch {
    return null
  }
}

export function lerTokens(config: ConfiguracaoDoSpotify): Tokens | null {
  const t = lerJson<Partial<Tokens>>(localStorage.getItem(config.chave))
  if (
    typeof t?.acesso !== 'string' ||
    typeof t.renovacao !== 'string' ||
    typeof t.venceEm !== 'number'
  )
    return null
  return t as Tokens
}

function guardarTokens(config: ConfiguracaoDoSpotify, tokens: Tokens) {
  localStorage.setItem(config.chave, JSON.stringify(tokens))
}

export function apagarTokens(config: ConfiguracaoDoSpotify): void {
  localStorage.removeItem(config.chave)
}

interface RespostaDoToken {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  error?: string
}

async function pedirToken(
  corpo: Record<string, string>,
  buscar: typeof fetch,
): Promise<{ status: number; dado: RespostaDoToken }> {
  let resposta: Response
  try {
    resposta = await buscar(TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(corpo),
    })
  } catch {
    throw new ErroDoSpotify('sem-rede')
  }
  const dado = (await resposta.json().catch(() => ({}))) as RespostaDoToken
  return { status: resposta.status, dado }
}

export type ResultadoDaConexao = 'conectado' | 'recusado' | 'erro'

/**
 * Troca o código da volta pelos tokens. null quando não há volta pendente.
 * "recusado" é a pessoa ter cancelado na tela do Spotify.
 */
export async function concluirConexao(
  config: ConfiguracaoDoSpotify,
  buscar: typeof fetch = fetch,
  agora: () => number = Date.now,
  usuario = '',
): Promise<ResultadoDaConexao | null> {
  const retorno = lerJson<Retorno>(
    sessionStorage.getItem(chaveDoRetorno(config)),
  )
  if (!retorno) return null
  const pendente = lerJson<Pendente>(
    sessionStorage.getItem(chaveDoPendente(config)),
  )
  sessionStorage.removeItem(chaveDoRetorno(config))
  const desistir = (resultado: ResultadoDaConexao) => {
    sessionStorage.removeItem(chaveDoPendente(config))
    return resultado
  }
  if (retorno.error === 'access_denied') return desistir('recusado')
  // O state confere que a volta é a desta conexão, e não um link de outro.
  if (!retorno.code || !pendente || pendente.estado !== retorno.state)
    return desistir('erro')
  // Outra conta entrou na Discoteca entre a ida e a volta.
  if (pendente.usuario !== usuario) return desistir('erro')
  try {
    const { status, dado } = await pedirToken(
      {
        client_id: config.clientId,
        grant_type: 'authorization_code',
        code: retorno.code,
        redirect_uri: config.retorno,
        code_verifier: pendente.verificador,
      },
      buscar,
    )
    if (status !== 200 || !dado.access_token || !dado.refresh_token)
      return desistir('erro')
    // Sair da conta durante a troca apaga a conexão pela metade: aí os
    // tokens não são guardados.
    const ainda = lerJson<Pendente>(
      sessionStorage.getItem(chaveDoPendente(config)),
    )
    if (ainda?.estado !== pendente.estado) return desistir('erro')
    guardarTokens(config, {
      acesso: dado.access_token,
      renovacao: dado.refresh_token,
      venceEm: agora() + (dado.expires_in ?? 3600) * 1000,
      conexao: aleatorio(12),
      usuario,
    })
    return desistir('conectado')
  } catch {
    return desistir('erro')
  }
}

let renovando: Promise<string> | null = null

/**
 * Um token de acesso válido, renovado se falta menos de um minuto (ou se
 * `forcar`). Uma renovação por vez: o Spotify pode trocar o refresh token, e
 * duas ao mesmo tempo gastariam o mesmo.
 */
export function tokenDeAcesso(
  config: ConfiguracaoDoSpotify,
  {
    forcar = false,
    buscar = fetch,
    agora = Date.now,
    conexao,
  }: {
    forcar?: boolean
    buscar?: typeof fetch
    agora?: () => number
    /** A conexão de quem pede: outra (reconectou, saiu) é recusada. */
    conexao?: string
  } = {},
): Promise<string> {
  const daConexao = (t: Tokens | null): t is Tokens =>
    t !== null && (conexao === undefined || t.conexao === conexao)
  const tokens = lerTokens(config)
  if (!daConexao(tokens)) return Promise.reject(new ErroDoSpotify('sem-sessao'))
  if (!forcar && tokens.venceEm - 60_000 > agora())
    return Promise.resolve(tokens.acesso)
  renovando ??= (async () => {
    try {
      const { status, dado } = await pedirToken(
        {
          client_id: config.clientId,
          grant_type: 'refresh_token',
          refresh_token: tokens.renovacao,
        },
        buscar,
      )
      // invalid_grant: venceu (6 meses), foi revogado ou trocado. Conectar
      // de novo é o único caminho.
      if (dado.error === 'invalid_grant') {
        // Outra aba pode ter renovado antes e trocado o refresh token: aí
        // vale o dela.
        const atuais = lerTokens(config)
        if (daConexao(atuais) && atuais.renovacao !== tokens.renovacao)
          return atuais.acesso
        apagarTokens(config)
        throw new ErroDoSpotify('sem-sessao', status)
      }
      if (status !== 200 || !dado.access_token)
        throw new ErroDoSpotify(status === 429 ? 'limite' : 'fora', status)
      const novos: Tokens = {
        acesso: dado.access_token,
        renovacao: dado.refresh_token ?? tokens.renovacao,
        venceEm: agora() + (dado.expires_in ?? 3600) * 1000,
        conexao: tokens.conexao,
        usuario: tokens.usuario,
      }
      // Enquanto o pedido ia, a pessoa pode ter saído da conta ou
      // desconectado (tokens apagados), ou outra aba renovado: não ressuscita
      // a conexão nem pisa no token da outra aba.
      const atuais = lerTokens(config)
      if (!daConexao(atuais)) throw new ErroDoSpotify('sem-sessao')
      if (atuais.renovacao !== tokens.renovacao) return atuais.acesso
      guardarTokens(config, novos)
      return novos.acesso
    } finally {
      renovando = null
    }
  })()
  return renovando
}
