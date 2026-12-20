// Sua escuta (DESIGN.md, Escutas; decisão 0019): Sua nota, a opinião de
// agora, salva no toque; e o histórico, em que cada escuta passa pelo diálogo.

import { useEffect, useId, useRef } from 'react'
import { DURACAO_DO_AVISO } from '../../componentes/avisos'
import {
  EstrelasDeLeitura,
  EstrelasInterativas,
} from '../../componentes/Estrelas'
import { IconeMais, IconeNovamente } from '../../componentes/icones'
import {
  useNotaNoToque,
  type EntradaDaNota,
} from '../../componentes/useNotaNoToque'
import type { Escuta } from '../../dados/banco'
import { formatarData } from '../../dominio/datas'
import { textoDaNota } from '../../dominio/registro'

const TEXTO =
  'inline-flex min-h-9 items-center rounded-md px-3 text-sm font-semibold transition-colors hover:bg-superficie max-[760px]:min-h-11'

export function SuaEscuta({
  nota,
  escutas,
  dialogoAberto,
  aoRegistrar,
  aoEditar,
}: {
  nota: EntradaDaNota
  /** A mais recente primeiro. */
  escutas: readonly Escuta[]
  dialogoAberto: boolean
  aoRegistrar: () => void
  aoEditar: (escuta: Escuta) => void
}) {
  const id = useId()
  const jaOuviu = escutas.length > 0
  return (
    <section aria-labelledby={`${id}-titulo`} className="max-w-[40rem]">
      <h2 id={`${id}-titulo`} className="tipo-headline">
        Sua escuta
      </h2>
      <NotaDeAgora {...nota} />
      <button
        type="button"
        onClick={aoRegistrar}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-primario px-4 font-semibold text-primario-tinta transition-colors hover:bg-primario-hover max-[480px]:w-full max-[480px]:justify-center"
      >
        {jaOuviu ? <IconeNovamente /> : <IconeMais />}
        {jaOuviu ? 'Registrar reescuta' : 'Registrar escuta'}
      </button>
      <Historico
        escutas={escutas}
        dialogoAberto={dialogoAberto}
        aoEditar={aoEditar}
      />
    </section>
  )
}

function NotaDeAgora(entrada: EntradaDaNota) {
  const { valor, mudar, recomecar } = useNotaNoToque(entrada)
  const id = useId()
  const linha = useRef<HTMLDivElement>(null)
  const ultima = useRef(0)

  // Os passos das setas formam uma série só enquanto o aviso deles está na
  // tela; depois disso, o Desfazer volta só o que vier.
  function salvar(nova: EntradaDaNota['nota']) {
    const agora = Date.now()
    if (agora - ultima.current > DURACAO_DO_AVISO) recomecar()
    ultima.current = agora
    void mudar(nova)
  }

  /** O botão tocado some com a nota nova: o foco vai às estrelas. */
  function escolher(nova: EntradaDaNota['nota']) {
    salvar(nova)
    linha.current?.querySelector<HTMLElement>('[role="slider"]')?.focus()
  }

  return (
    <div className="mt-5">
      <h3 id={id} className="tipo-titulo">
        Sua nota
      </h3>
      <div
        ref={linha}
        className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2"
      >
        <EstrelasInterativas valor={valor} aoMudar={salvar} rotuladoPor={id} />
        {/* O slider já diz o valor; o texto é para quem vê. */}
        <output
          aria-hidden="true"
          className={
            valor === undefined
              ? 'text-tinta-suave'
              : 'min-w-[2.5ch] font-cartaz text-[28px] leading-none font-bold'
          }
        >
          {valor === undefined ? 'Sem nota' : textoDaNota(valor)}
        </output>
        {/* Com o toque, o 0 e a nota vazia não têm estrela para tocar. */}
        <span className="-ml-3 flex">
          {valor !== 0 && (
            <button type="button" onClick={() => escolher(0)} className={TEXTO}>
              Dar 0
            </button>
          )}
          {valor !== undefined && (
            <button
              type="button"
              onClick={() => escolher(undefined)}
              className={TEXTO}
            >
              Tirar nota
            </button>
          )}
        </span>
      </div>
      <p className="mt-2 text-sm text-tinta-suave">
        Sua opinião de agora sobre o disco; salva no toque. Cada escuta guarda a
        nota daquele dia.
      </p>
    </div>
  )
}

function Historico({
  escutas,
  dialogoAberto,
  aoEditar,
}: {
  escutas: readonly Escuta[]
  dialogoAberto: boolean
  aoEditar: (escuta: Escuta) => void
}) {
  const id = useId()
  const titulo = useRef<HTMLHeadingElement>(null)
  const quantas = useRef(escutas.length)
  const sumiu = useRef(false)

  // Excluir pelo diálogo tira da tela o Editar que o abriu: o foco vai ao
  // título. O diálogo pode fechar antes ou depois de a lista encurtar.
  useEffect(() => {
    if (escutas.length < quantas.current) sumiu.current = true
    quantas.current = escutas.length
    if (!sumiu.current || dialogoAberto) return
    sumiu.current = false
    if (document.activeElement === document.body)
      titulo.current?.focus({ preventScroll: true })
  }, [escutas.length, dialogoAberto])

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="mt-8 border-t border-linha pt-6"
    >
      <div className="flex items-baseline gap-3">
        <h3
          ref={titulo}
          id={`${id}-titulo`}
          tabIndex={-1}
          className="tipo-titulo outline-none"
        >
          Suas escutas
        </h3>
        {/* A lista rola por dentro: o total diz que há mais do que aparece. */}
        {escutas.length > 1 && (
          <p className="text-sm text-tinta-suave">{escutas.length} no total</p>
        )}
      </div>
      {escutas.length === 0 ? (
        <p className="mt-2 text-tinta-suave">
          Nenhuma escuta ainda. Registre a primeira quando terminar de ouvir.
        </p>
      ) : (
        <ol className="mt-3 max-h-[22rem] overflow-y-auto pr-1">
          {escutas.map((escuta, i) => (
            <LinhaDaEscuta
              key={escuta.id}
              escuta={escuta}
              primeira={i === escutas.length - 1}
              aoEditar={() => aoEditar(escuta)}
            />
          ))}
        </ol>
      )}
    </section>
  )
}

function LinhaDaEscuta({
  escuta,
  primeira,
  aoEditar,
}: {
  escuta: Escuta
  primeira: boolean
  aoEditar: () => void
}) {
  const dia = formatarData(escuta.data)
  return (
    <li className="border-linha py-3 not-first:border-t">
      <div className="flex min-h-9 items-center gap-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <time dateTime={escuta.data} className="font-semibold tabular-nums">
            {dia}
          </time>{' '}
          <span className="text-sm text-tinta-suave">
            {primeira ? 'Primeira escuta' : 'Reescuta'}
          </span>
        </p>
        <button
          type="button"
          aria-label={`Editar a escuta de ${dia}`}
          onClick={aoEditar}
          className={`ml-auto ${TEXTO}`}
        >
          Editar
        </button>
      </div>
      {escuta.nota === undefined ? (
        <p className="text-sm text-tinta-suave">Sem nota</p>
      ) : (
        <p className="flex items-center gap-2 text-sm font-semibold">
          <EstrelasDeLeitura nota={escuta.nota} />
          <span aria-hidden="true">{textoDaNota(escuta.nota)}</span>
        </p>
      )}
      {escuta.resenha && (
        <p className="mt-1.5 max-w-[62ch] break-words whitespace-pre-line">
          {escuta.resenha}
        </p>
      )}
    </li>
  )
}
