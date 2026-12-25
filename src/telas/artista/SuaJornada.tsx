import { Link } from 'react-router'
import { ComPontos } from '../../componentes/ComPontos'
import { ColunaDaJornada } from '../../componentes/ColunaDaJornada'
import { OuvirNoSpotify } from '../../componentes/OuvirNoSpotify'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { enderecoDaAba } from './abas'
import { rotuloDosSulcos, textoDoProgresso } from './textosDaJornada'

const LINK =
  'tipo-titulo break-words underline decoration-contorno/60 decoration-1 hover:decoration-destaque'

/**
 * Sua jornada no cabeçalho do artista (história 28), em todas as abas: os
 * sulcos, o disco da vez e o Spotify, que na aba Jornada já está no card do
 * disco.
 */
export function SuaJornada({
  mbid,
  jornada,
  comSpotify,
  className,
}: {
  mbid: string
  jornada: JornadaLida
  comSpotify: boolean
  className: string
}) {
  const { proximo, seguinte, estados } = jornada
  return (
    <ColunaDaJornada
      estados={estados}
      // O fio termina na base do LP, e o que passar dela fica na linha que sobra.
      className={`min-[1181px]:row-end-5 min-[1181px]:mb-4 max-[1180px]:mt-2 max-[1180px]:[&>p:not([role])]:col-[2/-1] ${className}`}
      rotulo={rotuloDosSulcos(jornada)}
      acao={
        proximo &&
        comSpotify && (
          <OuvirNoSpotify
            disco={proximo}
            seguinte={seguinte}
            curtoNoCelular
            className="col-span-full max-[1180px]:col-span-1"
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
