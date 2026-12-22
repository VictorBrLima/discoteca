import { useEffect, useRef, useState, type Ref } from 'react'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { IconeSeta } from '../componentes/icones'
import { OuvirNoSpotify } from '../componentes/OuvirNoSpotify'
import type { JornadaLida } from '../dados/consultasDaJornada'
import { anoDe } from '../dominio/datas'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import { textoDaPosicao } from './artista/textosDaJornada'

export interface JornadaEmAndamento extends JornadaLida {
  proximo: DiscoDaDiscografia
}

/** Uma fileira no computador; cada card pede o link do Spotify à rede. */
const A_VISTA = 3

/**
 * O próximo disco de cada jornada em andamento (história 80; DESIGN.md, Card
 * de jornada do Início), a mexida por último primeiro.
 */
export function ContinueSuaJornada({
  jornadas,
}: {
  jornadas: readonly JornadaEmAndamento[]
}) {
  const [todas, setTodas] = useState(false)
  const primeiroQueEntrou = useRef<HTMLAnchorElement>(null)
  const visiveis = todas ? jornadas : jornadas.slice(0, A_VISTA)

  // O botão some ao ser tocado: o foco segue para o que ele trouxe.
  useEffect(() => {
    if (todas) primeiroQueEntrou.current?.focus()
  }, [todas])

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
        O próximo disco de cada artista, na ordem de lançamento.
      </p>
      <ul className="grid grid-cols-3 gap-6 @max-[72rem]:grid-cols-2 @max-[44rem]:grid-cols-1">
        {visiveis.map((jornada, i) => (
          <CardDaJornada
            key={jornada.artistaId}
            jornada={jornada}
            refDoArtista={i === A_VISTA ? primeiroQueEntrou : undefined}
          />
        ))}
      </ul>
      {visiveis.length < jornadas.length && (
        <button
          type="button"
          onClick={() => setTodas(true)}
          className="mt-6 inline-flex min-h-11 items-center rounded-md border border-contorno px-4 font-semibold transition-colors hover:border-tinta hover:bg-superficie"
        >
          Mostrar as {jornadas.length} jornadas
        </button>
      )}
    </section>
  )
}

function CardDaJornada({
  jornada,
  refDoArtista,
}: {
  jornada: JornadaEmAndamento
  refDoArtista?: Ref<HTMLAnchorElement>
}) {
  const { artistaId, nome, proximo } = jornada
  const ano = anoDe(proximo.data)
  return (
    <li className="flex min-w-0 flex-col">
      <Link
        ref={refDoArtista}
        to={`/artista/${artistaId}`}
        className="inline-flex min-h-11 max-w-[calc(100%-1.5rem)] items-center gap-1 self-start rounded-t-md bg-cobalto pr-2.5 pl-3.5 text-[15px] font-semibold text-papel no-underline transition-colors hover:bg-cobalto-fundo hover:underline"
      >
        <span className="truncate">{nome}</span>
        <IconeSeta className="size-4 rotate-180" />
      </Link>
      <div className="grid flex-1 grid-cols-[120px_minmax(0,1fr)] content-start gap-5 rounded-md rounded-tl-none border border-t-[3px] border-linha border-t-cobalto bg-superficie p-5 max-[760px]:grid-cols-[88px_minmax(0,1fr)] max-[760px]:gap-x-3.5 max-[760px]:gap-y-4 max-[760px]:p-4">
        {/* O título ao lado já leva ao disco: a capa fica fora do Tab. */}
        <Link
          to={`/album/${proximo.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="row-span-2 self-start max-[760px]:row-span-1"
        >
          <Capa
            key={proximo.id}
            titulo={proximo.titulo}
            releaseGroup={proximo.id}
            className="w-full"
          />
        </Link>
        <div className="min-w-0 max-[760px]:self-center">
          <h2 className="tipo-headline break-words">
            <Link
              to={`/album/${proximo.id}`}
              className="no-underline hover:underline"
            >
              {proximo.titulo}
            </Link>
          </h2>
          <p className="mt-2 text-sm text-tinta-suave tabular-nums">
            {[ano, textoDaPosicao(jornada)]
              .filter((parte) => parte !== null)
              .join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-[760px]:col-span-full">
          <OuvirNoSpotify disco={proximo} />
        </div>
      </div>
    </li>
  )
}
