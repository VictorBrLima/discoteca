import { Link } from 'react-router'
import { ComPontos } from '../../componentes/ComPontos'
import { ColunaDaJornada } from '../../componentes/ColunaDaJornada'
import { Escutar } from '../../componentes/Escutar'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { enderecoDaAba } from './abas'
import { rotuloDosSulcos, textoDoProgresso } from './textosDaJornada'

const LINK =
  'tipo-titulo break-words underline decoration-contorno/60 decoration-1 hover:decoration-destaque'

/**
 * Sua jornada no cabeçalho do artista (história 28), em todas as abas: os
 * sulcos, o disco da vez e o Escutar, que na aba Jornada já está no card do
 * disco.
 */
export function SuaJornada({
  mbid,
  jornada,
  comEscutar,
  className,
}: {
  mbid: string
  jornada: JornadaLida
  comEscutar: boolean
  className: string
}) {
  const { proximo, seguinte, estados } = jornada
  return (
    <ColunaDaJornada
      estados={estados}
      // O fio termina na base do LP, e o que passar dela fica na linha que sobra.
      className={`min-[1181px]:row-end-5 min-[1181px]:mb-4 max-[1180px]:mt-2 min-[761px]:max-[1180px]:[&>p:not([role])]:col-[2/-1] ${className}`}
      rotulo={rotuloDosSulcos(jornada)}
      acao={
        proximo &&
        comEscutar && (
          <Escutar
            disco={proximo}
            seguinte={seguinte}
            estreito
            className="col-span-full min-[761px]:max-[1180px]:col-span-1"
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
