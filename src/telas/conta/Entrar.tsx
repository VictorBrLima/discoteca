// Entrar (Fase 8, docs/fase-8.md, F8-1): a conta é obrigatória (decisão 0018).
// Com o Google, num toque; ou com o e-mail, que traz um link e um código. O
// código serve no app instalado, em que o link do e-mail abre no navegador e
// não no app.

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { FaixaQA } from '../../componentes/FaixaQA'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeAlerta, IconeCadeado } from '../../componentes/icones'
import { Logotipo } from '../../componentes/Logotipo'
import type { ErroDaConta, ServicoDeConta } from '../../conta/tipos'
import { useBanco } from '../../dados/contextoBanco'
import { useAmbiente } from '../../contextoAmbiente'

const BOTAO_PRIMARIO =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover disabled:cursor-wait disabled:opacity-60'

const CAMPO =
  'h-11 w-full rounded-md border border-contorno bg-fundo px-3 focus:border-destaque aria-invalid:border-2 aria-invalid:border-erro'

function mensagemDo(erro: unknown): string {
  switch ((erro as ErroDaConta | undefined)?.motivo) {
    case 'limite':
      return 'Foram muitos e-mails nesta hora. Espere alguns minutos ou entre com o Google.'
    case 'codigo':
      return 'Esse código não vale ou já passou do prazo. Confira o e-mail ou peça outro.'
    case 'sem-rede':
      return 'Sem internet. Para entrar, a Discoteca precisa de conexão.'
    case 'servidor':
      return 'O servidor da Discoteca não respondeu. Tente de novo em alguns instantes.'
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

export function Entrar({ servico }: { servico: ServicoDeConta }) {
  // Fora do roteador: o título da aba vem daqui.
  const { faixaQA } = useAmbiente()
  useEffect(() => {
    document.title = faixaQA ? 'QA · Entrar · Discoteca' : 'Entrar · Discoteca'
  }, [faixaQA])
  const id = useId()
  const temDados = useTemDadosLocais()
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(() =>
    servico.erroDoRetorno()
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

  return (
    <div className="min-h-dvh">
      <FaixaQA />
      <header className="border-b border-linha">
        <div className="conteudo flex min-h-[68px] items-center py-3.5">
          <Logotipo />
          <span className="sr-only">Discoteca</span>
        </div>
      </header>
      <main className="conteudo grid gap-x-16 gap-y-10 py-14 max-[760px]:py-10 min-[900px]:grid-cols-[minmax(0,1fr)_26rem]">
        <section aria-labelledby={`${id}-titulo`} className="max-w-[40rem]">
          <h1 id={`${id}-titulo`} className="tipo-display">
            Entrar
          </h1>
          <p className="mt-5 tipo-rotulo">
            Suas notas, resenhas e jornadas ficam na sua conta e valem no
            celular e no computador.
          </p>
          <p className="mt-6 flex items-start gap-3 text-tinta-suave">
            <IconeCadeado className="mt-0.5 size-5 flex-none text-destaque" />
            Os dados são seus: exportar o backup e apagar a conta ficam sempre
            nas Configurações.
          </p>
          {temDados && (
            <p className="mt-4 text-tinta-suave">
              O que você já registrou neste navegador sobe para a conta assim
              que você entrar.
            </p>
          )}
        </section>

        <div className="self-start rounded-md border border-linha bg-superficie p-6">
          {enviadoPara ? (
            <form onSubmit={confirmar} noValidate>
              <h2 className="tipo-titulo">Confira o e-mail</h2>
              <p className="mt-2 text-tinta-suave">
                Mandamos um link e um código para{' '}
                <strong className="break-all text-tinta">{enviadoPara}</strong>.
                Toque no link neste aparelho, ou digite o código aqui.
              </p>
              <label
                htmlFor={`${id}-codigo`}
                className="mt-5 block tipo-rotulo"
              >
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
          )}
        </div>
      </main>
    </div>
  )
}
