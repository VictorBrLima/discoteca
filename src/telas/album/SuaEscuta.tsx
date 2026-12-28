// Sua escuta (DESIGN.md, Escutas; decisão 0019): Sua nota, a opinião de
// agora, salva no toque; e o histórico, em que cada escuta passa pelo diálogo.

import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import { useId, useRef } from 'react'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import {
  IconeMais,
  IconeNovamente,
  IconeRegistrar,
} from '../../componentes/icones'
import { NotaDeAgora } from '../../componentes/NotaDeAgora'
import { useFocoAoEncurtar } from '../../componentes/useFocoAoEncurtar'
import type { EntradaDaNota } from '../../componentes/useNotaNoToque'
import type { Escuta, Nota } from '../../dados/banco'
import { formatarData } from '../../dominio/datas'
import { temUmaNotaSo, textoDaNota } from '../../dominio/registro'
import { BotaoPublicar } from '../comunidade/BotaoPublicar'

const TEXTO =
  'inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold transition-colors hover:bg-superficie'

export function SuaEscuta({
  nota,
  escutas,
  ouvindo,
  aoRegistrar,
}: {
  nota: EntradaDaNota
  escutas: readonly Escuta[]
  ouvindo: boolean
  aoRegistrar: () => void
}) {
  const id = useId()
  const jaOuviu = escutas.length > 0
  return (
    <section aria-labelledby={`${id}-titulo`}>
      {/* A aba já mostra este nome. */}
      <h2 id={`${id}-titulo`} className="sr-only">
        Sua escuta
      </h2>
      <NotaDeAgora
        entrada={nota}
        // Com uma nota só, não há o que distinguir (decisão 0082).
        explicacao={
          temUmaNotaSo(escutas, nota.nota)
            ? undefined
            : 'Sua opinião de agora, salva no toque. A nota de cada escuta fica no histórico.'
        }
      />
      <button
        type="button"
        onClick={aoRegistrar}
        // Um amarelo por vez (decisão 0052): antes de ouvir, o do Spotify;
        // ouvindo, este; depois, o do próximo disco.
        className={`mt-5 inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold transition-colors max-[480px]:w-full max-[480px]:justify-center ${ouvindo ? 'bg-primario text-primario-tinta hover:bg-primario-hover' : 'border border-contorno hover:border-tinta hover:bg-superficie'}`}
      >
        <span className="contents max-[760px]:hidden">
          {jaOuviu ? <IconeNovamente /> : <IconeMais />}
        </span>
        <IconeRegistrar className="size-[22px] min-[760px]:hidden" />
        {jaOuviu ? 'Registrar reescuta' : 'Registrar escuta'}
      </button>
    </section>
  )
}

/**
 * Suas escutas: à parte de Sua escuta porque, numa coluna só, as faixas
 * ficam entre as duas. O ♥ é de todo dia; o histórico, de consulta.
 */
export function Historico({
  escutas,
  suaNota,
  dialogoAberto,
  aoEditar,
}: {
  /** A mais recente primeiro. */
  escutas: readonly Escuta[]
  suaNota: Nota | undefined
  dialogoAberto: boolean
  aoEditar: (escuta: Escuta) => void
}) {
  const id = useId()
  const titulo = useRef<HTMLHeadingElement>(null)
  useFocoAoEncurtar(titulo, escutas.length, dialogoAberto)

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="max-w-[40rem] border-t border-linha pt-6 max-[1180px]:border-t-0 max-[1180px]:pt-0"
    >
      <div className="flex items-baseline gap-3">
        <h2
          ref={titulo}
          id={`${id}-titulo`}
          tabIndex={-1}
          className="tipo-titulo outline-none"
        >
          Suas escutas
        </h2>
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
              mostrarNota={!temUmaNotaSo(escutas, suaNota)}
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
  mostrarNota,
  aoEditar,
}: {
  escuta: Escuta
  primeira: boolean
  /** Numa nota só, ela já está em Sua nota (decisão 0082). */
  mostrarNota: boolean
  aoEditar: () => void
}) {
  const { data } = escuta
  const dia = data && formatarData(data)
  const nome = dia ? `a escuta de ${dia}` : 'a escuta sem data'
  return (
    <li className="border-linha py-3 not-first:border-t">
      <div className="flex min-h-9 items-center gap-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          {dia ? (
            <time dateTime={data} className="font-semibold tabular-nums">
              {dia}
            </time>
          ) : (
            <span className="font-semibold">Sem data</span>
          )}{' '}
          <span className="text-sm text-tinta-suave">
            {!dia ? 'Já conhecia' : primeira ? 'Primeira escuta' : 'Reescuta'}
          </span>
        </p>
        <span className="ml-auto flex flex-wrap justify-end">
          {/* Só o que tem opinião e dia vai à comunidade (Fase 9); o que
              perdeu o dia depois de publicado ainda pode sair de lá. */}
          {(escuta.nota !== undefined || escuta.resenha) && (
            <BotaoPublicar
              tipo="resenha"
              origemId={escuta.id}
              sobre={nome}
              soTirar={!dia}
            />
          )}
          <button
            type="button"
            aria-label={`Editar ${nome}`}
            onClick={aoEditar}
            className={TEXTO}
          >
            Editar
          </button>
        </span>
      </div>
      {!mostrarNota ? null : escuta.nota === undefined ? (
        <p className="text-sm text-tinta-suave">Sem nota</p>
      ) : (
        <p className="flex items-center gap-2 text-sm font-semibold">
          <EstrelasDeLeitura nota={escuta.nota} />
          <span aria-hidden="true">{textoDaNota(escuta.nota)}</span>
        </p>
      )}
      {escuta.resenha && (
        <TextoDaResenha texto={escuta.resenha} className="mt-1.5" />
      )}
    </li>
  )
}
