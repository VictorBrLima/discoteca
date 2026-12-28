import type { RefObject } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { Escutar } from '../../componentes/Escutar'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeRegistrar, IconeSeta } from '../../componentes/icones'
import { SANGRA } from '../../componentes/pontaAPonta'
import { SeloAVista } from '../../componentes/seloAVista'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import type { DiscoDaDiscografia } from '../../dominio/jornada'
import { textoDaNota } from '../../dominio/registro'

const ACAO = `${BOTAO_SECUNDARIO} min-h-12 justify-center px-2! no-underline`

/**
 * O disco da vez no celular (decisão 0095): a capa entre a do disco anterior e
 * a do próximo da linha do tempo, que saem pelas bordas da tela.
 */
export function DiscoEntreOsVizinhos({
  jornada,
  disco,
  meta,
  titulo,
  aoRegistrar,
}: {
  jornada: JornadaLida
  disco: DiscoDaDiscografia
  /** "1997 · Disco 3 de 9 · 2 ouvidos" */
  meta: string
  titulo: RefObject<HTMLHeadingElement | null>
  aoRegistrar: () => void
}) {
  const { linha } = jornada
  const lugar = linha.findIndex((item) => item.disco.id === disco.id)
  const anterior = linha[lugar - 1]?.disco
  const proximo = linha[lugar + 1]?.disco
  const nota = useRegistroDosDiscos(anterior ? [anterior.id] : [])?.get(
    anterior?.id ?? '',
  )?.nota
  return (
    <section aria-labelledby="jornada-titulo">
      <div
        className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden py-0.5 ${SANGRA}`}
      >
        <CapaVizinha disco={anterior} className="justify-end" />
        <Link
          to={`/album/${disco.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block w-[min(60vw,max(136px,28svh))]"
        >
          <Capa
            key={disco.id}
            titulo={disco.titulo}
            releaseGroup={disco.id}
            grande
            className="w-full outline-2 outline-sulco-atual"
          />
        </Link>
        <CapaVizinha disco={proximo} className="justify-start" />
      </div>
      <div className="mt-1 flex justify-between gap-6 text-sm text-tinta-suave">
        {anterior ? (
          <Vizinho disco={anterior} lado="anterior" nota={nota} />
        ) : (
          <span />
        )}
        {proximo && <Vizinho disco={proximo} lado="próximo" />}
      </div>
      {/* Ao marcar como ouvido, o leitor de tela diz qual é o próximo. */}
      <div aria-live="polite" className="mt-1 text-center">
        <h2
          ref={titulo}
          id="jornada-titulo"
          tabIndex={-1}
          className="tipo-display break-words outline-none max-[760px]:text-[2.75rem] max-[340px]:text-[2.1rem]"
        >
          {disco.titulo}
        </h2>
        <p className="mt-2 text-[15px] text-tinta-suave tabular-nums">{meta}</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="col-span-full">
          <Escutar disco={disco} seguinte={jornada.seguinte} />
        </div>
        <button
          type="button"
          onClick={aoRegistrar}
          className={`${ACAO} border-destaque! text-destaque`}
        >
          <IconeRegistrar className="size-[22px]" />
          <span>
            Registrar <span className="max-[380px]:sr-only">escuta</span>
          </span>
        </button>
        <Link to={`/album/${disco.id}`} className={ACAO}>
          Abrir disco
        </Link>
      </div>
    </section>
  )
}

/** Sai pela borda da tela; o nome embaixo é o link para quem usa o teclado. */
function CapaVizinha({
  disco,
  className,
}: {
  disco?: DiscoDaDiscografia
  className: string
}) {
  return (
    <div className={`flex min-w-0 ${className}`}>
      {disco && (
        <Link
          to={`/album/${disco.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block w-[min(45vw,max(104px,21svh))] flex-none"
        >
          {/* A capa da Apple não se corta (0086): valem as iniciais. */}
          <SeloAVista value={false}>
            <Capa
              key={disco.id}
              titulo={disco.titulo}
              releaseGroup={disco.id}
              className="w-full opacity-55"
            />
          </SeloAVista>
        </Link>
      )}
    </div>
  )
}

function Vizinho({
  disco,
  lado,
  nota,
}: {
  disco: DiscoDaDiscografia
  lado: 'anterior' | 'próximo'
  nota?: number
}) {
  const antes = lado === 'anterior'
  return (
    <Link
      to={`/album/${disco.id}`}
      aria-label={`Disco ${lado}: ${disco.titulo}${nota === undefined ? '' : `, sua nota ${textoDaNota(nota)}`}`}
      className={`flex min-h-11 min-w-0 items-center gap-1 no-underline ${antes ? '-ml-1' : '-mr-1 flex-row-reverse text-right'}`}
    >
      <IconeSeta className={`size-4 flex-none ${antes ? '' : 'rotate-180'}`} />
      <span className="line-clamp-2 min-w-0 leading-tight">{disco.titulo}</span>
      {nota !== undefined && (
        <span className="font-semibold text-destaque">{textoDaNota(nota)}</span>
      )}
    </Link>
  )
}
