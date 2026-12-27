// Entrar (Fase 8, docs/fase-8.md, F8-1): o que é pessoal pede a conta, na
// tela inteira; no catálogo, aberto a todos, a conta só aparece na hora de
// guardar algo, num diálogo (decisão 0060).
// Com o Google, num toque; ou com o e-mail, que traz um link e um código. O
// código serve no app instalado, em que o link do e-mail abre no navegador e
// não no app.

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
  DIALOGO,
  LINK,
} from '../../componentes/estilos'
import {
  IconeAlerta,
  IconeCadeado,
  IconeDoGoogle,
} from '../../componentes/icones'
import type { ErroDaConta, ServicoDeConta } from '../../conta/tipos'
import { useBanco } from '../../dados/contextoBanco'
import { useAmbiente } from '../../contextoAmbiente'
import { enderecoDaRota } from '../../enderecos'
import { useTituloDaPagina } from '../../tituloDaPagina'

function mensagemDo(erro: unknown): string {
  switch ((erro as ErroDaConta | undefined)?.motivo) {
    case 'limite':
      return 'Foram muitos e-mails nesta hora. Espere alguns minutos ou entre com o Google.'
    case 'codigo':
      return 'Esse código não vale ou já passou do prazo. Confira o e-mail ou peça outro.'
    case 'sem-rede':
      return 'Sem internet. Para entrar, a Discoteca precisa de conexão.'
    case 'servidor':
      return 'A Discoteca não respondeu. Tente de novo em alguns instantes.'
    default:
      return 'Não deu para entrar. Tente de novo.'
  }
}

/** Há o que subir: registros de antes da conta, neste navegador. */
function useTemDadosLocais(): boolean {
  const banco = useBanco()
  return (
    useLiveQuery(async () => {
      const [escutas, jornadas, biblioteca, favoritas] = await Promise.all([
        banco.escutas.count(),
        banco.jornadas.count(),
        banco.biblioteca.count(),
        banco.favoritas.count(),
      ])
      return escutas + jornadas + biblioteca + favoritas > 0
    }, [banco]) ?? false
  )
}

/** As duas formas de entrar; `loginFalhou` abre com o erro do retorno. */
function FormularioDeEntrar({
  servico,
  loginFalhou = false,
}: {
  servico: ServicoDeConta
  loginFalhou?: boolean
}) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(
    loginFalhou
      ? 'O login não terminou. Tente de novo, com o Google ou com o e-mail.'
      : null,
  )
  const [aviso, setAviso] = useState('')

  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro(null)
    setAviso('')
    try {
      await acao()
    } catch (e) {
      setErro(mensagemDo(e))
    } finally {
      setOcupado(false)
    }
  }

  function pedir(evento: FormEvent) {
    evento.preventDefault()
    const destino = email.trim()
    void executar(async () => {
      await servico.pedirCodigo(destino)
      setEnviadoPara(destino)
      setCodigo('')
    })
  }

  function confirmar(evento: FormEvent) {
    evento.preventDefault()
    if (!enviadoPara) return
    void executar(() =>
      servico.confirmarCodigo(enviadoPara, codigo.replace(/\s/g, '')),
    )
  }

  const erroNoCampo = erro && (
    <p
      id={`${id}-erro`}
      role="alert"
      className="mt-3 flex items-start gap-2 font-semibold"
    >
      <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
      {erro}
    </p>
  )

  return enviadoPara ? (
    <form onSubmit={confirmar} noValidate>
      <h2 className="tipo-titulo">Confira o e-mail</h2>
      <p className="mt-2 text-tinta-suave">
        Mandamos um link e um código para{' '}
        <strong className="break-all text-tinta">{enviadoPara}</strong>. Toque
        no link neste aparelho, ou digite o código aqui.
      </p>
      <label htmlFor={`${id}-codigo`} className="mt-5 block tipo-rotulo">
        Código
      </label>
      <input
        id={`${id}-codigo`}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`mt-2 ${CAMPO} tracking-[0.2em]`}
      />
      {erroNoCampo}
      <button
        type="submit"
        disabled={ocupado || codigo.trim().length < 6}
        className={`mt-5 w-full ${BOTAO_PRIMARIO}`}
      >
        Entrar
      </button>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
        <button
          type="button"
          disabled={ocupado}
          onClick={() =>
            void executar(async () => {
              await servico.pedirCodigo(enviadoPara)
              setAviso('Mandamos outro e-mail.')
            })
          }
          className="min-h-11 tipo-rotulo text-tinta-suave hover:text-tinta"
        >
          Mandar de novo
        </button>
        <button
          type="button"
          onClick={() => {
            setEnviadoPara(null)
            setErro(null)
            setAviso('')
          }}
          className="min-h-11 tipo-rotulo text-tinta-suave hover:text-tinta"
        >
          Usar outro e-mail
        </button>
      </div>
      <p role="status" className="min-h-6 text-tinta-suave">
        {aviso}
      </p>
    </form>
  ) : (
    <>
      <button
        type="button"
        disabled={ocupado}
        onClick={() => void executar(() => servico.entrarComGoogle())}
        className={`w-full justify-center ${BOTAO_SECUNDARIO}`}
      >
        <IconeDoGoogle />
        Entrar com o Google
      </button>
      <p className="my-6 flex items-center gap-3 tipo-pequeno text-tinta-suave before:h-px before:flex-1 before:bg-linha after:h-px after:flex-1 after:bg-linha">
        ou com o e-mail
      </p>
      <form onSubmit={pedir} noValidate>
        <label htmlFor={`${id}-email`} className="block tipo-rotulo">
          E-mail
        </label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className={`mt-2 ${CAMPO}`}
        />
        {erroNoCampo}
        <button
          type="submit"
          disabled={ocupado || !/^\S+@\S+\.\S+$/.test(email.trim())}
          className={`mt-5 w-full ${BOTAO_PRIMARIO}`}
        >
          Receber o código
        </button>
      </form>
    </>
  )
}

/** O que a conta guarda e de quem são os dados. */
function SobreAConta() {
  const temDados = useTemDadosLocais()
  const ambiente = useAmbiente()
  return (
    <>
      <p className="mt-4 flex items-start gap-3 text-tinta-suave">
        <IconeCadeado className="mt-0.5 size-5 flex-none text-destaque" />
        <span>
          Os dados são seus: exportar o backup e apagar a conta ficam sempre nas
          Configurações. Veja a{' '}
          {/* O diálogo fica fora do roteador; noutra aba, nada se perde. */}
          <a
            href={enderecoDaRota(ambiente, 'privacidade')}
            target="_blank"
            rel="noreferrer"
            className={LINK}
          >
            privacidade
          </a>
          .
        </span>
      </p>
      {temDados && (
        <p className="mt-4 text-tinta-suave">
          O que você já registrou neste navegador sobe para a conta assim que
          você entrar.
        </p>
      )}
    </>
  )
}

/** No lugar de uma tela pessoal (Biblioteca, Diário…), dentro do Layout. */
export function Entrar({ servico }: { servico: ServicoDeConta }) {
  useTituloDaPagina('Entrar')
  return (
    <div className="grid gap-x-16 gap-y-10 min-[900px]:grid-cols-[minmax(0,1fr)_26rem]">
      <section aria-labelledby="entrar-titulo" className="max-w-[40rem]">
        <h1
          id="entrar-titulo"
          tabIndex={-1}
          className="tipo-display outline-none"
        >
          Entrar
        </h1>
        <p className="mt-5 mb-6 tipo-rotulo">
          Esta página precisa da sua conta. Nela ficam suas notas, resenhas e
          jornadas, no celular e no computador.
        </p>
        <SobreAConta />
      </section>
      <div className="self-start rounded-md border border-linha bg-superficie p-6">
        <FormularioDeEntrar servico={servico} />
      </div>
    </div>
  )
}

/** Por cima do catálogo, que continua no mesmo lugar. Montado = aberto. */
export function DialogoDeEntrar({
  servico,
  para,
  loginFalhou,
  aoFechar,
}: {
  servico: ServicoDeConta
  /** Completa "Crie a conta para…". */
  para?: string
  loginFalhou?: boolean
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (dialogo.current && !dialogo.current.open) dialogo.current.showModal()
  }, [])
  return (
    <dialog
      ref={dialogo}
      aria-labelledby={id}
      onClose={aoFechar}
      className={DIALOGO}
    >
      <h2 id={id} className="tipo-headline">
        {para ? `Crie a conta para ${para}` : 'Entrar ou criar a conta'}
      </h2>
      <p className="mt-2 text-tinta-suave">
        É grátis, e quem já tem conta entra do mesmo jeito. Depois, você{' '}
        {para ? 'continua de onde parou' : 'volta para esta página'}.
      </p>
      <div className="mt-6">
        <FormularioDeEntrar servico={servico} loginFalhou={loginFalhou} />
      </div>
      <SobreAConta />
      <button
        type="button"
        onClick={() => dialogo.current?.close()}
        className={`mt-3 ${BOTAO_FANTASMA}`}
      >
        Agora não
      </button>
    </dialog>
  )
}
