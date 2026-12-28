import { Link } from 'react-router'
import { ComPontos } from '../../componentes/ComPontos'
import { ColunaDaJornada } from '../../componentes/ColunaDaJornada'
import { Escutar } from '../../componentes/Escutar'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { enderecoDaAba } from './abas'
import { rotuloDosSulcos, textoDoProgresso } from './textosDaJornada'

const LINK =
  'line-clamp-2 tipo-titulo break-words underline decoration-contorno/60 decoration-1 hover:decoration-destaque'

/**
 * Sua jornada no cabeçalho do artista (história 28), em todas as abas: os
 * sulcos, o disco da vez e o Escutar, que na aba Jornada já está no card do
 * disco.
 */
export function SuaJornada({
  mbid,
  jornada,
  comEscutar,
}: {
  mbid: string
  jornada: JornadaLida
  comEscutar: boolean
}) {
  const { proximo, seguinte, estados } = jornada
  return (
    <ColunaDaJornada
      estados={estados}
      // O fio termina na base do LP, e o que passar dela fica na linha que sobra.
      className="min-[1181px]:row-end-5 min-[1181px]:mb-4 max-[1180px]:mt-2 max-[1180px]:[&>p:not([role])]:col-[2/-1]"
      rotulo={rotuloDosSulcos(jornada)}
      acao={
        proximo &&
        comEscutar && (
          <Escutar
            disco={proximo}
            seguinte={seguinte}
            estreito
            className="min-[1181px]:col-span-full"
          />
        )
      }
    >
      {proximo ? (
        <Link to={`/album/${proximo.id}`} className={LINK}>
          {proximo.titulo}
        </Link>
      ) : (
        <Link to={enderecoDaAba(mbid, 'jornada')} replace className={LINK}>
          Jornada completa
        </Link>
      )}
      <p className="mt-1 text-sm text-tinta-suave tabular-nums">
        <ComPontos texto={textoDoProgresso(jornada)} />
      </p>
    </ColunaDaJornada>
  )
}

/** A jornada na Visão geral do celular (decisão 0095): uma linha, sem os sulcos. */
export function SuaJornadaNoCelular({
  mbid,
  jornada,
}: {
  mbid: string
  jornada: JornadaLida
}) {
  const { proximo, seguinte } = jornada
  return (
    <aside
      aria-labelledby="sua-jornada-titulo"
      className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t border-contorno/55 pt-3.5"
    >
      <div className="min-w-0">
        <h2 id="sua-jornada-titulo" className="sr-only">
          Sua jornada
        </h2>
        <Link
          to={proximo ? `/album/${proximo.id}` : enderecoDaAba(mbid, 'jornada')}
          replace={!proximo}
          className={LINK}
        >
          {proximo ? proximo.titulo : 'Jornada completa'}
        </Link>
        <p className="mt-0.5 text-sm text-tinta-suave tabular-nums">
          <ComPontos texto={textoDoProgresso(jornada)} />
        </p>
      </div>
      {proximo && <Escutar disco={proximo} seguinte={seguinte} curto />}
    </aside>
  )
}
