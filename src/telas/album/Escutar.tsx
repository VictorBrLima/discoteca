// Escutar (decisão 0083): o disco em todos os streamings onde ele está, sempre
// por link direto. No computador, os botões ficam à vista, com o Spotify numa
// linha só dele. No celular, um botão só: na primeira vez, abre a lista;
// depois, vai direto ao último serviço usado, e a seta mostra os outros.

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { avisoDaEdicao } from '../../componentes/avisoDaEdicao'
import { Capa } from '../../componentes/Capa'
import { ACAO_NA_FAIXA } from '../../componentes/estilos'
import {
  IconeAbrir,
  IconeFechar,
  IconeForaDoApp,
  IconeTocar,
} from '../../componentes/icones'
import { useOndeOuvir } from '../../componentes/useOndeOuvir'
import { anoDe } from '../../dominio/datas'
import { separarLugares, type LugarParaOuvir } from '../../dominio/ondeOuvir'
import { lembrarServico, useServicoLembrado } from '../../servicoDeOuvir'
import { irParaOndeOuvir } from './irParaOndeOuvir'

interface Disco {
  id: string
  titulo: string
  data?: string | null
}

const FRASE = 'basis-full text-sm text-tinta-suave max-[760px]:text-center'
const NO_CELULAR = 'min-[760px]:hidden'
const NO_COMPUTADOR = 'max-[760px]:hidden'

export function Escutar({
  disco,
  pedida,
  secundario,
  semApple = false,
}: {
  disco: Disco
  /** A edição do endereço (`?edicao=`), se houver. */
  pedida: string | null
  /** Só contorno, quando o amarelo da tela é de outra ação. */
  secundario: boolean
  /** O selo da Apple, logo abaixo, já leva a ela (decisão 0080). */
  semApple?: boolean
}) {
  const { consulta, lido, procurando, ...todos } = useOndeOuvir(disco, pedida)
  const lugares = todos.lugares.filter(
    (l) => !semApple || l.servico !== 'Apple Music',
  )
  const lembrado = useServicoLembrado()
  // No computador, a ordem dos botões não muda debaixo do mouse.
  const [aoAbrir] = useState(lembrado)
  const [aberta, setAberta] = useState(false)
  const gatilho = useRef<HTMLButtonElement>(null)
  // Escolher na lista troca o botão que a abriu: o foco vai ao que ficou.
  const jaAbriu = useRef(false)
  useEffect(() => {
    if (aberta) jaAbriu.current = true
    else if (jaAbriu.current) gatilho.current?.focus()
  }, [aberta])
  const cores = secundario
    ? 'border border-contorno text-tinta hover:border-tinta hover:bg-superficie'
    : 'bg-primario text-primario-tinta hover:bg-primario-hover'
  const botao = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold no-underline transition-colors max-[760px]:min-h-12 max-[760px]:flex-1 ${cores}`

  if (consulta.error)
    return (
      <p className={FRASE}>
        Não deu para buscar onde escutar este disco.{' '}
        <button
          type="button"
          onClick={() => void consulta.refetch()}
          className={ACAO_NA_FAIXA}
        >
          Buscar de novo
        </button>
      </p>
    )

  if (!lido || (lugares.length === 0 && procurando))
    return (
      <p
        role="status"
        className="inline-flex min-h-11 items-center justify-center rounded-md border border-dashed border-contorno px-4 text-sm text-tinta-suave max-[760px]:min-h-12 max-[760px]:w-full"
      >
        Buscando onde escutar…
      </p>
    )

  if (lugares.length === 0) {
    if (semApple) return null
    return (
      <p className={FRASE}>
        {lido.exibida === lido.original
          ? 'A Discoteca não tem um link para escutar este disco.'
          : 'Esta edição não tem link para escutar.'}
      </p>
    )
  }

  const usado = lugares.find((l) => l.servico === lembrado)
  // O Spotify pede uma linha só dele, e por isso, tendo link, é sempre o de
  // cima no computador: os outros estão à vista, a um toque também.
  const [primeiro] = lugares
  const noComputador =
    primeiro.servico === 'Spotify'
      ? primeiro
      : (lugares.find((l) => l.servico === aoAbrir) ?? primeiro)
  const noCelular = lugares.length === 1 ? primeiro : usado

  const link = (lugar: LugarParaOuvir, onde = '') => (
    <a
      href={lugar.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Ouvir no ${lugar.servico}: ${disco.titulo}`}
      onClick={() => lembrarServico(lugar.servico)}
      className={`${botao} ${onde}`}
    >
      <IconeTocar className="size-[18px]" />
      Ouvir no {lugar.servico}
    </a>
  )
  const aviso = (lugar: LugarParaOuvir, onde = '') =>
    lugar.outraEdicao && (
      <p className={`${FRASE} ${onde}`}>{avisoDaEdicao(lugar.outraEdicao)}</p>
    )
  const iguais = noCelular === noComputador

  return (
    <>
      <div className="flex gap-0.5 max-[760px]:w-full">
        {link(noComputador, iguais ? '' : NO_COMPUTADOR)}
        {noCelular && !iguais && link(noCelular, NO_CELULAR)}
        {!noCelular && (
          <button
            ref={gatilho}
            type="button"
            aria-haspopup="dialog"
            aria-label={`Escutar ${disco.titulo}`}
            onClick={() => setAberta(true)}
            className={`${botao} ${NO_CELULAR}`}
          >
            <IconeTocar className="size-[18px]" />
            Escutar
          </button>
        )}
        {noCelular && lugares.length > 1 && (
          <button
            ref={gatilho}
            type="button"
            aria-haspopup="dialog"
            aria-label={`Escutar ${disco.titulo} em outro lugar`}
            onClick={() => setAberta(true)}
            className={`inline-flex min-h-12 w-13 flex-none items-center justify-center rounded-md transition-colors ${cores} ${NO_CELULAR}`}
          >
            <IconeAbrir className="size-5" />
          </button>
        )}
      </div>
      {aviso(noComputador, iguais ? '' : NO_COMPUTADOR)}
      {noCelular && !iguais && aviso(noCelular, NO_CELULAR)}
      <OutrosNoComputador
        disco={disco}
        lugares={lugares.filter((l) => l !== noComputador)}
      />
      {aberta && (
        <Lista
          disco={disco}
          lugares={lugares}
          noBotao={noCelular?.servico}
          comCapa={!semApple}
          aoFechar={() => setAberta(false)}
        />
      )}
    </>
  )
}

/** "Edição especial de 2017", quando o link não é do disco na tela. */
function edicaoDoLink({ outraEdicao }: LugarParaOuvir): string | undefined {
  if (!outraEdicao) return undefined
  const ano = anoDe(outraEdicao.edicao.date)
  return `${outraEdicao.marca ?? 'Outra edição'}${ano ? ` de ${ano}` : ''}`
}

function OutrosNoComputador({
  disco,
  lugares,
}: {
  disco: Disco
  lugares: readonly LugarParaOuvir[]
}) {
  if (lugares.length === 0) return null
  const { principais, outros } = separarLugares(lugares)
  return (
    <div
      className={`flex basis-full flex-wrap items-center gap-2 ${NO_COMPUTADOR}`}
    >
      <span className="mr-1 text-sm text-tinta-suave">Ou em</span>
      {principais.map((lugar) => {
        const edicao = edicaoDoLink(lugar)
        return (
          <a
            key={lugar.servico}
            href={lugar.url}
            target="_blank"
            rel="noreferrer"
            title={edicao}
            aria-label={`Ouvir no ${lugar.servico}: ${disco.titulo}${edicao ? `, ${edicao}` : ''}`}
            onClick={() => lembrarServico(lugar.servico)}
            className="inline-flex min-h-11 items-center rounded-md border border-contorno/60 px-4 tipo-rotulo no-underline transition-colors hover:border-tinta hover:bg-superficie"
          >
            {lugar.servico}
          </a>
        )
      })}
      {outros.length > 0 && (
        <button
          type="button"
          aria-label={`Mais ${outros.length} ${outros.length === 1 ? 'lugar' : 'lugares'} para ouvir`}
          onClick={irParaOndeOuvir}
          className={`ml-2 text-sm ${ACAO_NA_FAIXA}`}
        >
          Mais {outros.length}
        </button>
      )}
    </div>
  )
}

/** A lista do celular, presa no pé da tela. */
function Lista({
  disco,
  lugares,
  noBotao,
  comCapa,
  aoFechar,
}: {
  disco: Disco
  lugares: readonly LugarParaOuvir[]
  noBotao?: string
  comCapa: boolean
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const { principais, outros } = separarLugares(lugares)
  const spotify = principais.filter((l) => l.servico === 'Spotify')

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  const linhas = (lista: readonly LugarParaOuvir[]): ReactNode => (
    <ul>
      {lista.map((lugar) => {
        const edicao = edicaoDoLink(lugar)
        return (
          <li key={lugar.servico} className="border-t border-linha">
            <a
              href={lugar.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Ouvir no ${lugar.servico}${edicao ? `, ${edicao}` : ''}`}
              onClick={() => {
                lembrarServico(lugar.servico)
                dialogo.current?.close()
              }}
              className="flex min-h-[52px] items-center gap-3 py-2 font-semibold transition-colors hover:text-destaque"
            >
              <span className="min-w-0 flex-1">
                {lugar.servico}
                {edicao && (
                  <span className="block text-sm font-normal text-tinta-suave">
                    {edicao}
                  </span>
                )}
              </span>
              {noBotao === lugar.servico && (
                <span className="text-sm text-destaque">No botão</span>
              )}
              <IconeForaDoApp className="size-[18px] flex-none text-tinta-suave" />
            </a>
          </li>
        )
      })}
    </ul>
  )

  // Fora da faixa: dentro dela, os tokens são os do cobalto.
  return createPortal(
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      onClick={(evento) => {
        // Só o fundo é o próprio dialog: o conteúdo o cobre inteiro.
        if (evento.target === dialogo.current) dialogo.current.close()
      }}
      className="mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-md border-t border-linha bg-superficie text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)]"
    >
      <div className="px-4 pt-4 pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center gap-3">
          {comCapa && (
            <Capa
              titulo={disco.titulo}
              releaseGroup={disco.id}
              className="w-12"
            />
          )}
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
              Escutar {disco.titulo}
            </h2>
            <p className="text-sm text-tinta-suave">Abre direto no disco</p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => dialogo.current?.close()}
            className="-mr-2.5 inline-flex size-11 flex-none items-center justify-center rounded-md text-tinta-suave -outline-offset-4 transition-colors hover:bg-superficie-elevada hover:text-tinta"
          >
            <IconeFechar />
          </button>
        </div>
        {/* O Spotify pede um espaço só dele, longe dos outros. */}
        {spotify.length > 0 && <div className="mb-3">{linhas(spotify)}</div>}
        {linhas(principais.filter((l) => l.servico !== 'Spotify'))}
        {outros.length > 0 && (
          <details className="group border-t border-linha">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2 text-[15px] text-tinta-suave [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                Mais {outros.length}: {outros.map((l) => l.servico).join(', ')}
              </span>
              <IconeAbrir className="size-5 flex-none group-open:rotate-180" />
            </summary>
            {linhas(outros)}
          </details>
        )}
        {lugares.length > 1 && (
          <p className="mt-3 text-sm text-tinta-suave">
            O botão lembra o último que você usou.
          </p>
        )}
      </div>
    </dialog>,
    document.body,
  )
}
