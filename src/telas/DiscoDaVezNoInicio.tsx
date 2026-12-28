import { useState } from 'react'
import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { ComPontos } from '../componentes/ComPontos'
import { Escutar } from '../componentes/Escutar'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import { IconeSeta } from '../componentes/icones'
import {
  CAPA_LARGA,
  SANGRA,
  SOME_NO_PE,
  TITULO_LONGO,
} from '../componentes/pontaAPonta'
import { useAdiantarDiscos } from '../componentes/useAdiantarDiscos'
import { anoDe } from '../dominio/datas'
import { ehDaLoja } from '../dominio/loja'
import type { JornadaEmAndamento } from './jornadasDoInicio'

/** Quantas das outras jornadas aparecem antes do "Ver todas". */
const A_VISTA = 4

/**
 * O alto do Início no celular (decisão 0095): o próximo disco da jornada
 * mexida por último, com a capa de ponta a ponta, e as outras em linhas.
 */
export function DiscoDaVezNoInicio({
  jornadas: [daVez, ...outras],
}: {
  jornadas: readonly JornadaEmAndamento[]
}) {
  // O próximo de cada jornada abre na hora (decisão 0055).
  useAdiantarDiscos([daVez, ...outras].map((j) => j.proximo))
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
      <Capona jornada={daVez} />
      {outras.length > 0 && <OutrasJornadas jornadas={outras} />}
    </div>
  )
}

function Capona({ jornada }: { jornada: JornadaEmAndamento }) {
  const { para, nome, proximo, posicao, total, criadaPorVoce, autor } = jornada
  const ano = anoDe(proximo.data)
  // A capa da Apple não se corta (decisão 0086): fica inteira, no centro.
  const larga = !ehDaLoja(proximo.id)
  return (
    <section
      aria-labelledby="inicio-titulo"
      className={`relative -mt-8 faixa pb-6 ${SANGRA}`}
    >
      <h1 id="inicio-titulo" tabIndex={-1} className="sr-only">
        Continue sua jornada
      </h1>
      {/* O título embaixo já leva ao disco: a capa fica fora do Tab. */}
      <Link
        to={`/album/${proximo.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className={larga ? `block ${SOME_NO_PE}` : 'mx-auto block w-3/5 pt-6'}
      >
        <Capa
          key={proximo.id}
          titulo={proximo.titulo}
          releaseGroup={proximo.id}
          grande
          larga={larga}
          className={`w-full ${larga ? CAPA_LARGA : ''}`}
        />
      </Link>
      <div
        className={`relative conteudo text-center ${larga ? '-mt-3.5' : 'mt-5'}`}
      >
        <h2
          className={`break-words ${proximo.titulo.length > TITULO_LONGO ? 'tipo-display-compacto' : 'tipo-display'}`}
        >
          <Link
            to={`/album/${proximo.id}`}
            className="cartaz-em-duas-linhas no-underline"
          >
            {proximo.titulo}
          </Link>
        </h2>
        <p className="mt-2 tipo-titulo">
          <Link
            to={para}
            // A área de toque passa do texto: 44px de altura.
            className="relative underline decoration-contorno/60 decoration-1 after:absolute after:inset-x-0 after:-inset-y-[11px]"
          >
            {nome}
          </Link>
        </p>
        <p className="mt-2 mb-4 text-[15px] text-tinta-suave tabular-nums">
          {ano !== null && `${ano} · `}
          <b className="font-semibold text-tinta">
            Disco {posicao} de {total}
          </b>{' '}
          {autor
            ? `da jornada de ${autor}`
            : criadaPorVoce
              ? 'da jornada que você criou'
              : 'da sua jornada'}
        </p>
        <Escutar disco={proximo} />
      </div>
    </section>
  )
}

function OutrasJornadas({
  jornadas,
}: {
  jornadas: readonly JornadaEmAndamento[]
}) {
  const [todas, setTodas] = useState(false)
  const aVista = todas ? jornadas : jornadas.slice(0, A_VISTA)
  return (
    <section aria-labelledby="outras-jornadas">
      <h2
        id="outras-jornadas"
        tabIndex={-1}
        className="mb-3 tipo-headline outline-none"
      >
        Suas outras jornadas
      </h2>
      <ul>
        {aVista.map(({ para, nome, proximo, posicao, total }) => (
          <li key={para} className="border-t border-linha">
            <Link
              to={`/album/${proximo.id}`}
              className="flex items-center gap-3.5 py-2.5 no-underline"
            >
              <Capa
                titulo={proximo.titulo}
                releaseGroup={proximo.id}
                className="w-14"
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold break-words">
                  {proximo.titulo}
                </span>{' '}
                <span className="line-clamp-2 text-sm break-words text-tinta-suave tabular-nums">
                  <ComPontos texto={`${nome} · Disco ${posicao} de ${total}`} />
                </span>
              </span>
              <IconeSeta className="size-5 flex-none rotate-180 text-tinta-suave" />
            </Link>
          </li>
        ))}
      </ul>
      {aVista.length < jornadas.length && (
        <button
          type="button"
          onClick={() => {
            setTodas(true)
            // O botão some: o foco volta ao título da lista.
            document.getElementById('outras-jornadas')?.focus()
          }}
          className={`mt-3 w-full justify-center ${BOTAO_SECUNDARIO}`}
        >
          Ver todas ({jornadas.length})
        </button>
      )}
    </section>
  )
}
