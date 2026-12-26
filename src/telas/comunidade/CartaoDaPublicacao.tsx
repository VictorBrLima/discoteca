// Uma publicação da comunidade (Fase 9, docs/fase-9.md): o autor, a resenha
// ou a lista, a curtida e, em "Mais", denunciar e bloquear. Usado no feed, na
// página da pessoa e na aba Comunidade do Álbum.

import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import { Capa } from '../../componentes/Capa'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  DIALOGO,
  LINK,
} from '../../componentes/estilos'
import { IconeCoracao } from '../../componentes/icones'
import type {
  ListaPublica,
  MotivoDaDenuncia,
  Publicacao,
} from '../../conta/comunidade'
import { useConta } from '../../conta/useConta'
import { formatarData } from '../../dominio/datas'
import { tamanhoDaLista } from '../../dominio/colecoes'
import { hojeLocal, textoDaNota } from '../../dominio/registro'
import { Avatar } from './Avatar'
import { useAcoesDaComunidade } from './useComunidade'

/** Os três primeiros discos da lista, sem repetir a capa. */
function capasDe({ discos, itens }: ListaPublica) {
  const todos = discos ?? itens.map((i) => i.retrato.album)
  return [...new Map(todos.map((d) => [d.albumId, d])).values()].slice(0, 3)
}

export function CartaoDaPublicacao({
  publicacao,
  semAutor = false,
  semDisco = false,
}: {
  publicacao: Publicacao
  /** Na página da pessoa, o autor já está no título. */
  semAutor?: boolean
  /** Na aba Comunidade do Álbum, o disco já está na página. */
  semDisco?: boolean
}) {
  const { autor } = publicacao
  const dia = formatarData(hojeLocal(new Date(publicacao.publicadaEm)))
  return (
    <article className="border-linha py-5 not-first:border-t">
      {!semAutor && (
        <p className="mb-3 flex items-center gap-3">
          <Avatar perfil={autor} />
          <span className="min-w-0">
            <Link
              to={`/pessoa/${autor.arroba}`}
              className="block truncate font-semibold hover:underline"
            >
              {autor.nome ?? `@${autor.arroba}`}
            </Link>
            <span className="block text-sm text-tinta-suave">
              @{autor.arroba} ·{' '}
              {publicacao.tipo === 'resenha' ? 'resenha' : 'lista'} de {dia}
            </span>
          </span>
        </p>
      )}
      {publicacao.tipo === 'resenha' ? (
        <div className="flex gap-4">
          {!semDisco && (
            <Link
              to={`/album/${publicacao.albumId}`}
              className="flex-none"
              tabIndex={-1}
              aria-hidden="true"
            >
              <Capa
                titulo={publicacao.retrato.titulo}
                releaseGroup={publicacao.albumId}
                className="size-16"
              />
            </Link>
          )}
          <div className="min-w-0">
            {!semDisco && (
              <p>
                <Link
                  to={`/album/${publicacao.albumId}`}
                  className="font-semibold hover:underline"
                >
                  {publicacao.retrato.titulo}
                </Link>{' '}
                <span className="text-tinta-suave">
                  {publicacao.retrato.artista}
                  {publicacao.retrato.ano ? ` · ${publicacao.retrato.ano}` : ''}
                </span>
              </p>
            )}
            {publicacao.nota !== undefined && (
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                <EstrelasDeLeitura nota={publicacao.nota} />
                <span aria-hidden="true">{textoDaNota(publicacao.nota)}</span>
              </p>
            )}
            {publicacao.resenha && (
              <TextoDaResenha texto={publicacao.resenha} className="mt-1.5" />
            )}
            {semAutor && (
              <p className="mt-1 text-sm text-tinta-suave">Escuta de {dia}</p>
            )}
          </div>
        </div>
      ) : (
        <Link
          to={`/comunidade/${publicacao.id}`}
          className="group flex items-center gap-4"
        >
          <span aria-hidden="true" className="flex flex-none -space-x-6">
            {capasDe(publicacao).map((disco) => (
              <Capa
                key={disco.albumId}
                titulo={disco.titulo}
                releaseGroup={disco.albumId}
                className="size-16 rounded-xs ring-2 ring-fundo"
              />
            ))}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold group-hover:underline">
              {publicacao.nome}
            </span>
            <span className="block text-sm text-tinta-suave">
              {tamanhoDaLista(publicacao)}
            </span>
          </span>
        </Link>
      )}
      <AcoesDaPublicacao
        key={`${publicacao.curti}-${publicacao.curtidas}`}
        publicacao={publicacao}
      />
    </article>
  )
}

function AcoesDaPublicacao({ publicacao }: { publicacao: Publicacao }) {
  const acoes = useAcoesDaComunidade()
  const eu = useConta()?.usuario.id
  const avisar = useAvisar()
  const [mais, setMais] = useState(false)
  const [denunciando, setDenunciando] = useState(false)
  // A curtida aparece na hora; o que vem do servidor monta de novo (key).
  const [curti, setCurti] = useState(publicacao.curti)
  const [curtidas, setCurtidas] = useState(publicacao.curtidas)
  const idMais = useId()
  if (!acoes) return null
  const minha = publicacao.autor.id === eu
  const sobre =
    publicacao.tipo === 'resenha'
      ? `a resenha de ${publicacao.retrato.titulo}`
      : `a lista ${publicacao.nome}`

  async function curtir() {
    const nova = !curti
    setCurti(nova)
    setCurtidas((n) => n + (nova ? 1 : -1))
    try {
      if (nova) await acoes!.curtir(publicacao.id)
      else await acoes!.descurtir(publicacao.id)
    } catch {
      setCurti(!nova)
      setCurtidas((n) => n + (nova ? -1 : 1))
      avisar({ texto: 'Não deu para curtir. Tente de novo.' })
    }
  }

  async function bloquear() {
    try {
      await acoes!.bloquear(publicacao.autor.id)
      avisar({
        texto: `@${publicacao.autor.arroba} foi bloqueado. Desfaça em Configurações.`,
      })
    } catch {
      avisar({ texto: 'Não deu para bloquear. Tente de novo.' })
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4">
      <button
        type="button"
        aria-pressed={curti}
        aria-label={`Curtir ${sobre}`}
        disabled={minha}
        onClick={() => void curtir()}
        className={`${BOTAO_FANTASMA} disabled:cursor-default disabled:hover:text-tinta-suave ${curti ? 'text-coracao hover:text-coracao' : ''}`}
      >
        <IconeCoracao marcado={curti} className="size-5" />
        <span className="tabular-nums">{curtidas}</span>
        <span className="sr-only">
          {curtidas === 1 ? 'curtida' : 'curtidas'}
        </span>
      </button>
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
              Bloquear @{publicacao.autor.arroba}
            </button>
          </span>
        </>
      )}
      {denunciando && (
        <DialogoDeDenuncia
          sobre={sobre}
          aoEnviar={(motivo, detalhe) =>
            acoes.denunciar(publicacao.id, motivo, detalhe)
          }
          aoFechar={() => setDenunciando(false)}
        />
      )}
    </div>
  )
}

const MOTIVOS: { valor: MotivoDaDenuncia; nome: string }[] = [
  { valor: 'spam', nome: 'Propaganda ou spam' },
  { valor: 'ofensivo', nome: 'Ofensivo ou com ódio' },
  { valor: 'outro', nome: 'Outro motivo' },
]

function DialogoDeDenuncia({
  sobre,
  aoEnviar,
  aoFechar,
}: {
  sobre: string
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
            Obrigado. A publicação vai ser revista; se quiser parar de ver essa
            pessoa, bloqueie em "Mais".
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
            Quem publicou não sabe quem denunciou. Veja as{' '}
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
