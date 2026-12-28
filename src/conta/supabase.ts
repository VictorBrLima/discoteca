// A conta no Supabase (Fase 8, decisão 0037): login com o Google ou com o
// código do e-mail, e os registros na tabela `registros` (supabase/esquema.sql).
// A biblioteca carrega à parte, na primeira chamada, para não pesar na
// abertura. O servidor é do próprio app e grava: não passa por
// `cliente.obter`, que é para leituras com cache e fila (decisão 0037).

import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Ambiente } from '../ambiente'
import type { Mudanca, RegistroRemoto } from '../dominio/sincronizacao'
import { guardarDestino, recolherDestino } from './destino'
import { criarComunidade } from './supabaseComunidade'
import { criarConversa } from './supabaseConversa'
import { criarCorrecoes } from './supabaseCorrecoes'
import { criarJornadas } from './supabaseJornadas'
import { ErroDaConta, type ServicoDeConta, type Usuario } from './tipos'

/** O endereço e a chave pública do projeto; sem eles, o app fica sem conta. */
export interface ConfiguracaoDaConta {
  url: string
  chave: string
}

export function configuracaoDoAmbiente(): ConfiguracaoDaConta | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const chave = import.meta.env.VITE_SUPABASE_CHAVE as string | undefined
  return url && chave ? { url, chave } : null
}

/** Quantos registros o servidor devolve por pedido (o máximo do Supabase). */
const POR_PAGINA = 1000

const CAMPOS = 'tabela,chave,dados,excluido,alterado_em,sincronizado_em'

function usuarioDe(user: User | null | undefined): Usuario | null {
  if (!user) return null
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const texto = (v: unknown) =>
    typeof v === 'string' && v.trim() ? v.trim() : undefined
  return {
    id: user.id,
    email: user.email,
    nome: texto(meta.full_name) ?? texto(meta.name),
    foto: texto(meta.avatar_url) ?? texto(meta.picture),
  }
}

/** Traduz o erro do Supabase para o motivo que a tela entende. */
function erroDe(erro: unknown): ErroDaConta {
  const { code, status, name, message } = (erro ?? {}) as {
    code?: string
    status?: number
    name?: string
    message?: string
  }
  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    status === 429
  )
    return new ErroDaConta('limite', message)
  if (code === 'otp_expired' || code === 'invalid_credentials')
    return new ErroDaConta('codigo', message)
  if (typeof navigator !== 'undefined' && navigator.onLine === false)
    return new ErroDaConta('sem-rede', message)
  if (
    name === 'AuthRetryableFetchError' ||
    /fetch|network/i.test(message ?? '')
  )
    return new ErroDaConta('servidor', message)
  return new ErroDaConta('outro', message)
}

/** QA e PRD ficam na mesma origem: cada um guarda a sua sessão. */
const chaveDaSessaoDe = ({ nome }: Ambiente) => `discoteca-${nome}-sessao`

/** Sem abrir a biblioteca da conta: há uma sessão guardada neste navegador? */
export function temSessaoGuardada(ambiente: Ambiente): boolean {
  try {
    return localStorage.getItem(chaveDaSessaoDe(ambiente)) !== null
  } catch {
    return false
  }
}

export function criarServicoDeConta(
  ambiente: Ambiente,
  { url, chave }: ConfiguracaoDaConta,
): ServicoDeConta {
  // O Google e o link mandam o código, ou o erro, na própria URL. Lidos e
  // tirados de lá antes de o roteador ler o endereço, que também tem a busca
  // das telas (decisão 0061).
  const params = new URLSearchParams(location.search)
  const codigoDoRetorno = params.get('code')
  const loginDoRetorno = params.get('sb_flow_id')
  recolherDestino(ambiente)
  // O link vencido pode voltar com o erro depois do #.
  const doHash = /^#(?!\/)/.test(location.hash)
    ? new URLSearchParams(location.hash.slice(1))
    : null
  if (doHash?.has('error'))
    history.replaceState(history.state, '', location.pathname + location.search)
  let erroDoRetorno =
    params.get('error_description') ??
    params.get('error') ??
    (doHash?.has('error')
      ? (doHash.get('error_description') ?? doHash.get('error'))
      : null)

  const chaveDaSessao = chaveDaSessaoDe(ambiente)

  let cliente: Promise<SupabaseClient> | undefined
  function supabase(): Promise<SupabaseClient> {
    cliente ??= import('@supabase/supabase-js').then(
      async ({ createClient }) => {
        const novo = createClient(url, chave, {
          auth: {
            flowType: 'pkce',
            storageKey: chaveDaSessao,
            // O código já saiu do endereço: a troca é feita logo abaixo.
            detectSessionInUrl: false,
            persistSession: true,
            autoRefreshToken: true,
          },
        })
        if (codigoDoRetorno) {
          // O verificador fica neste navegador: um por login, quando a
          // biblioteca manda o id dele no endereço, ou o do último.
          const tem = (login: string) =>
            localStorage.getItem(`${chaveDaSessao}${login}-code-verifier`) !==
            null
          const flowId =
            loginDoRetorno && tem(`-flow-${loginDoRetorno}`)
              ? loginDoRetorno
              : undefined
          // Sem ele, o login começou noutro navegador: a pessoa só não entra.
          if (flowId || tem('')) {
            const { error } = await novo.auth.exchangeCodeForSession(
              codigoDoRetorno,
              flowId ? { flowId } : undefined,
            )
            if (error) erroDoRetorno ??= error.message
          }
        }
        return novo
      },
    )
    return cliente
  }

  const destino = () => `${location.origin}${ambiente.base}`

  return {
    async usuarioAtual() {
      const { data, error } = await (await supabase()).auth.getSession()
      if (error && !erroDoRetorno) erroDoRetorno = error.message
      return usuarioDe(data.session?.user)
    },

    aoMudar(avisar) {
      let desligar: (() => void) | undefined
      let ligado = true
      void supabase().then((s) => {
        if (!ligado) return
        const { data } = s.auth.onAuthStateChange((_evento, sessao) =>
          avisar(usuarioDe(sessao?.user)),
        )
        desligar = () => data.subscription.unsubscribe()
      })
      return () => {
        ligado = false
        desligar?.()
      }
    },

    erroDoRetorno: () => erroDoRetorno,

    async entrarComGoogle() {
      guardarDestino(ambiente)
      const { error } = await (
        await supabase()
      ).auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: destino() },
      })
      if (error) throw erroDe(error)
    },

    async pedirCodigo(email) {
      guardarDestino(ambiente)
      const { error } = await (
        await supabase()
      ).auth.signInWithOtp({
        email,
        options: { emailRedirectTo: destino(), shouldCreateUser: true },
      })
      if (error) throw erroDe(error)
    },

    async confirmarCodigo(email, codigo) {
      const { error } = await (
        await supabase()
      ).auth.verifyOtp({ email, token: codigo, type: 'email' })
      if (error) throw erroDe(error)
    },

    async sair() {
      // Só este navegador: a sessão dos outros aparelhos continua.
      const { error } = await (
        await supabase()
      ).auth.signOut({
        scope: 'local',
      })
      if (error) throw erroDe(error)
    },

    async apagarConta() {
      const s = await supabase()
      const { error } = await s.rpc('apagar_conta', {
        p_ambiente: ambiente.nome,
      })
      if (error) throw erroDe(error)
    },

    comunidade: criarComunidade(supabase, ambiente.nome),
    conversa: criarConversa(supabase, ambiente.nome),
    correcoes: criarCorrecoes(supabase, ambiente.nome),
    jornadas: criarJornadas(supabase, ambiente.nome),

    servidor: {
      async enviar(mudancas: Mudanca[]) {
        const { data, error } = await (
          await supabase()
        ).rpc('enviar_registros', {
          p_ambiente: ambiente.nome,
          p_registros: mudancas,
        })
        if (error) throw erroDe(error)
        return (data ?? []) as RegistroRemoto[]
      },

      async receber(desde: string) {
        const s = await supabase()
        const todos: RegistroRemoto[] = []
        let depois = desde
        for (;;) {
          const { data, error } = await s
            .from('registros')
            .select(CAMPOS)
            .eq('ambiente', ambiente.nome)
            .gt('sincronizado_em', depois)
            .order('sincronizado_em')
            .limit(POR_PAGINA)
          if (error) throw erroDe(error)
          const pagina = (data ?? []) as RegistroRemoto[]
          todos.push(...pagina)
          if (pagina.length < POR_PAGINA) return todos
          depois = pagina.at(-1)!.sincronizado_em!
        }
      },
    },
  }
}
