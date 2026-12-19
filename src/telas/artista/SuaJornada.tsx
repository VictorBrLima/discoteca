import { Link } from 'react-router'
import { OuvirNoSpotify } from '../../componentes/OuvirNoSpotify'
import { Sulcos } from '../../componentes/Sulcos'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { enderecoDaAba } from './abas'
import { rotuloDosSulcos, textoDoProgresso } from './textosDaJornada'

const LINK =
  'tipo-titulo break-words underline decoration-contorno/60 decoration-1 hover:decoration-destaque'

/**
 * A coluna Sua jornada do cabeçalho (DESIGN.md, Cabeçalho em faixa; história
 * 28), em todas as abas: os sulcos, o disco da vez e o Spotify, que na aba
 * Jornada já está no card do disco. Até 1180px, desce para baixo do texto, em
 * linha.
 */
export function SuaJornada({
  mbid,
  jornada,
  comSpotify,
}: {
  mbid: string
  jornada: JornadaLida
  comSpotify: boolean
}) {
  const { proximo, seguinte, estados } = jornada
  return (
    <aside
      aria-labelledby="sua-jornada-titulo"
      className="col-start-3 row-span-2 row-start-2 grid grid-cols-[88px_minmax(0,1fr)] content-center items-center gap-x-4 gap-y-3 self-stretch border-l border-contorno/55 pl-8 max-[1180px]:col-span-full max-[1180px]:col-start-1 max-[1180px]:row-span-1 max-[1180px]:row-start-auto max-[1180px]:grid-cols-[56px_minmax(0,1fr)_auto] max-[1180px]:border-t max-[1180px]:border-l-0 max-[1180px]:pt-4 max-[1180px]:pl-0 max-[760px]:gap-x-3"
    >
      <Sulcos
        discos={estados}
        tamanho={88}
        rotulo={rotuloDosSulcos(jornada)}
        className="max-[1180px]:size-14"
      />
      <div className="min-w-0">
        <h2 id="sua-jornada-titulo" className="text-sm text-tinta-suave">
          Sua jornada
        </h2>
        {proximo ? (
          <Link to={`/album/${proximo.id}`} className={LINK}>
            {proximo.titulo}
          </Link>
        ) : (
          <Link to={enderecoDaAba(mbid, 'jornada')} replace className={LINK}>
            Jornada completa
          </Link>
        )}
        <p className="text-sm text-tinta-suave tabular-nums">
          {textoDoProgresso(jornada)}
        </p>
      </div>
      {proximo && comSpotify && (
        <OuvirNoSpotify
          disco={proximo}
          seguinte={seguinte}
          curtoNoCelular
          className="col-span-full max-[1180px]:col-span-1"
        />
      )}
    </aside>
  )
}
