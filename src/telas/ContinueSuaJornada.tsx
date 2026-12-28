import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { Carrossel } from '../componentes/Carrossel'
import { IconeSeta } from '../componentes/icones'
import { useAdiantarDiscos } from '../componentes/useAdiantarDiscos'
import { Escutar } from '../componentes/Escutar'
import { anoDe } from '../dominio/datas'
import type { JornadaEmAndamento } from './jornadasDoInicio'

/**
 * O próximo disco de cada jornada em andamento (história 80; DESIGN.md, Card
 * de jornada do Início), a mexida por último primeiro, num carrossel: dois
 * cards e meio à vista (no celular, um e um pedaço), com setas para passar.
 */
export function ContinueSuaJornada({
  jornadas,
}: {
  jornadas: readonly JornadaEmAndamento[]
}) {
  // O próximo de cada jornada abre na hora (decisão 0055).
  useAdiantarDiscos(jornadas.map((j) => j.proximo))
  return (
    <section aria-labelledby="inicio-titulo" className="@container">
      <h1
        id="inicio-titulo"
        tabIndex={-1}
        className="tipo-display-compacto outline-none"
      >
        Continue sua jornada
      </h1>
      <p className="mt-4 mb-8 text-tinta-suave">
        O próximo disco de cada jornada.
      </p>
      <Carrossel anterior="Jornadas anteriores" proximo="Próximas jornadas">
        {jornadas.map((jornada) => (
          <CardDaJornada
            key={jornada.para}
            jornada={jornada}
            sozinho={jornadas.length === 1}
          />
        ))}
      </Carrossel>
    </section>
  )
}

function CardDaJornada({
  jornada,
  sozinho,
}: {
  jornada: JornadaEmAndamento
  /** Uma jornada só ocupa a largura toda, com a capa maior. */
  sozinho: boolean
}) {
  const { para, nome, proximo, posicao, total, criadaPorVoce, autor } = jornada
  const ano = anoDe(proximo.data)
  const credito = autor
    ? `Jornada de ${autor}`
    : criadaPorVoce && 'Criada por você'
  return (
    <li
      className={`flex flex-none snap-start flex-col self-stretch ${sozinho ? 'w-full' : 'w-[calc((100%-3rem)/2.5)] @max-[36rem]:w-[calc((100%-1.5rem)/1.2)]'}`}
    >
      <Link
        to={para}
        className="inline-flex min-h-11 max-w-[calc(100%-1.5rem)] items-center gap-1 self-start rounded-t-md bg-cobalto pr-2.5 pl-3.5 text-[15px] font-semibold text-papel no-underline transition-colors hover:bg-cobalto-fundo hover:underline"
      >
        <span className="truncate">{nome}</span>
        <IconeSeta className="size-4 rotate-180" />
      </Link>
      <div
        className={`grid flex-1 ${sozinho ? 'grid-cols-[160px_minmax(0,1fr)]' : 'grid-cols-[96px_minmax(0,1fr)]'} content-between gap-4 rounded-md rounded-tl-none border border-t-[3px] border-linha border-t-cobalto bg-superficie p-4 max-[760px]:grid-cols-[88px_minmax(0,1fr)] max-[760px]:gap-x-3.5 max-[760px]:gap-y-4 max-[760px]:p-4`}
      >
        {/* O título ao lado já leva ao disco: a capa fica fora do Tab. */}
        <Link
          to={`/album/${proximo.id}`}
          tabIndex={-1}
          aria-hidden="true"
          data-ancora-da-seta
          className={`self-start max-[760px]:row-span-1 ${sozinho ? 'row-span-2' : ''}`}
        >
          <Capa
            key={proximo.id}
            titulo={proximo.titulo}
            releaseGroup={proximo.id}
            className="w-full"
          />
        </Link>
        <div
          className={`min-w-0 max-[760px]:self-center ${sozinho ? '' : 'self-center'}`}
        >
          <h2 className="tipo-headline break-words">
            <Link
              to={`/album/${proximo.id}`}
              className="cartaz-em-duas-linhas no-underline hover:underline"
            >
              {proximo.titulo}
            </Link>
          </h2>
          <p className="mt-2 text-sm text-tinta-suave tabular-nums">
            {[ano, `Disco ${posicao} de ${total}`]
              .filter((parte) => parte !== null)
              .join(' · ')}
          </p>
          {credito && (
            <p className="mt-1 line-clamp-2 text-sm break-words">{credito}</p>
          )}
        </div>
        {/* Num card estreito, o botão ocupa a linha toda, embaixo da capa. */}
        <div
          className={`flex flex-wrap gap-2 max-[760px]:col-span-full ${sozinho ? '' : 'col-span-full'}`}
        >
          <Escutar disco={proximo} className={sozinho ? '' : 'w-full'} />
        </div>
      </div>
    </li>
  )
}
