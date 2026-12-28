// Curtir e, em "Mais", denunciar e bloquear: o mesmo numa publicação e num
// comentário (decisão 0068).

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  DIALOGO,
  LINK,
} from '../../componentes/estilos'
import { IconeCoracao } from '../../componentes/icones'
import type { MotivoDaDenuncia, Perfil } from '../../conta/comunidade'
import { useConta } from '../../conta/useConta'
import { useAcoesDaComunidade } from './useComunidade'

export function AcoesNaComunidade({
  sobre,
  autor,
  curtidas,
  curti,
  aoCurtir,
  aoDenunciar,
  children,
}: {
  /** Para o nome acessível: "a resenha de Kid A", "o comentário de @bia". */
  sobre: string
  autor: Pick<Perfil, 'id' | 'arroba'>
  curtidas: number
  curti: boolean
  aoCurtir: (nova: boolean) => Promise<void>
  aoDenunciar: (motivo: MotivoDaDenuncia, detalhe?: string) => Promise<void>
  /** Entre a curtida e "Mais". */
  children?: ReactNode
}) {
  const acoes = useAcoesDaComunidade()
  const eu = useConta()?.usuario.id
  const avisar = useAvisar()
  const [mais, setMais] = useState(false)
  const [denunciando, setDenunciando] = useState(false)
  const idMais = useId()
  if (!acoes) return null
  const minha = autor.id === eu

  async function bloquear() {
    try {
      await acoes!.bloquear(autor.id)
      avisar({
        texto: `Você bloqueou @${autor.arroba}. Desfaça em Configurações.`,
      })
    } catch {
      avisar({ texto: 'Não deu para bloquear. Tente de novo.' })
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4">
      <BotaoDeCurtir
        // A curtida que vem do servidor monta o botão de novo, e só ele: a
        // denúncia aberta continua.
        key={`${curti}-${curtidas}`}
        sobre={sobre}
        curti={curti}
        curtidas={curtidas}
        desligado={minha}
        aoCurtir={aoCurtir}
      />
      {children}
      {!minha && (
        <>
          <button
            type="button"
            aria-expanded={mais}
            aria-controls={idMais}
            onClick={() => setMais(!mais)}
            className={BOTAO_FANTASMA}
          >
            Mais
          </button>
          <span id={idMais} hidden={!mais} className="contents">
            <button
              type="button"
              onClick={() => setDenunciando(true)}
              className={BOTAO_FANTASMA}
            >
              Denunciar
            </button>
            <button
              type="button"
              onClick={() => void bloquear()}
              className={BOTAO_FANTASMA}
            >
              Bloquear @{autor.arroba}
            </button>
          </span>
        </>
      )}
      {denunciando && (
        <DialogoDeDenuncia
          sobre={sobre}
          aoEnviar={aoDenunciar}
          aoFechar={() => setDenunciando(false)}
        />
      )}
    </div>
  )
}

function BotaoDeCurtir({
  sobre,
  curti: jaCurti,
  curtidas: deInicio,
  desligado,
  aoCurtir,
}: {
  sobre: string
  curti: boolean
  curtidas: number
  desligado: boolean
  aoCurtir: (nova: boolean) => Promise<void>
}) {
  const avisar = useAvisar()
  // A curtida aparece na hora, antes de o servidor responder.
  const [curti, setCurti] = useState(jaCurti)
  const [curtidas, setCurtidas] = useState(deInicio)

  async function curtir() {
    const nova = !curti
    setCurti(nova)
    setCurtidas((n) => n + (nova ? 1 : -1))
    try {
      await aoCurtir(nova)
    } catch {
      setCurti(!nova)
      setCurtidas((n) => n + (nova ? -1 : 1))
      avisar({ texto: 'Não deu para curtir. Tente de novo.' })
    }
  }

  return (
    <button
      type="button"
      aria-pressed={curti}
      aria-label={`Curtir ${sobre}`}
      disabled={desligado}
      onClick={() => void curtir()}
      className={`${BOTAO_FANTASMA} disabled:cursor-default disabled:hover:text-tinta-suave ${curti ? 'text-coracao!' : ''}`}
    >
      <IconeCoracao marcado={curti} className="size-5" />
      <span className="tabular-nums">{curtidas}</span>
      <span className="sr-only">{curtidas === 1 ? 'curtida' : 'curtidas'}</span>
    </button>
  )
}

const MOTIVOS: { valor: MotivoDaDenuncia; nome: string }[] = [
  { valor: 'spam', nome: 'Propaganda ou spam' },
  { valor: 'ofensivo', nome: 'Ofensivo ou com ódio' },
  { valor: 'outro', nome: 'Outro motivo' },
]

export function DialogoDeDenuncia({
  sobre,
  depois = 'A denúncia vai ser lida; se quiser parar de ver essa pessoa, bloqueie em "Mais".',
  aoEnviar,
  aoFechar,
}: {
  sobre: string
  /** O que se lê depois do "Obrigado". */
  depois?: string
  aoEnviar: (motivo: MotivoDaDenuncia, detalhe?: string) => Promise<void>
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const [motivo, setMotivo] = useState<MotivoDaDenuncia>('spam')
  const [detalhe, setDetalhe] = useState('')
  const [estado, setEstado] = useState<
    'aberto' | 'enviando' | 'enviado' | 'erro'
  >('aberto')

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setEstado('enviando')
    try {
      await aoEnviar(motivo, detalhe.trim() || undefined)
      setEstado('enviado')
    } catch {
      setEstado('erro')
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className={DIALOGO}
    >
      {estado === 'enviado' ? (
        <>
          <h2 id={`${id}-titulo`} className="tipo-titulo">
            Denúncia enviada
          </h2>
          <p role="status" className="mt-2 text-tinta-suave">
            Obrigado. {depois}
          </p>
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className={`mt-6 ${BOTAO_SECUNDARIO}`}
          >
            Fechar
          </button>
        </>
      ) : (
        <form onSubmit={enviar}>
          <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
            Denunciar {sobre}
          </h2>
          <fieldset className="mt-4">
            <legend className="tipo-rotulo">Motivo</legend>
            {MOTIVOS.map((m) => (
              <label
                key={m.valor}
                className="mt-1 flex min-h-11 cursor-pointer items-center gap-3"
              >
                <input
                  type="radio"
                  name={`${id}-motivo`}
                  value={m.valor}
                  checked={motivo === m.valor}
                  onChange={() => setMotivo(m.valor)}
                  className="size-5 accent-destaque"
                />
                {m.nome}
              </label>
            ))}
          </fieldset>
          <p className="mt-2 text-sm text-tinta-suave">
            Quem escreveu não sabe quem denunciou. Veja as{' '}
            <Link to="/regras" className={LINK}>
              regras da comunidade
            </Link>
            .
          </p>
          <label htmlFor={`${id}-detalhe`} className="mt-4 block tipo-rotulo">
            Detalhes (opcional)
          </label>
          <textarea
            id={`${id}-detalhe`}
            rows={3}
            maxLength={500}
            value={detalhe}
            onChange={(e) => setDetalhe(e.target.value)}
            className="mt-2 w-full rounded-md border border-contorno bg-fundo px-3 py-2 focus:border-destaque"
          />
          {estado === 'erro' && (
            <p role="alert" className="mt-3 font-semibold">
              Não deu para enviar. Tente de novo.
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={estado === 'enviando'}
              className={BOTAO_PRIMARIO}
            >
              Enviar denúncia
            </button>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className={BOTAO_SECUNDARIO}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
