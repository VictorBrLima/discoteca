import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { ColunaDaJornada } from '../../componentes/ColunaDaJornada'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import { anoDe } from '../../dominio/datas'
import { enderecoDaAba } from '../artista/abas'

const LINK =
  'relative block tipo-titulo break-words underline decoration-contorno/60 decoration-1 after:absolute after:-inset-x-2 after:-inset-y-2.5 hover:decoration-destaque'

/**
 * A coluna da jornada no cabeçalho do álbum (decisão 0052): o disco que vem
 * depois deste. O lugar deste a lista ao lado já mostra; no celular, em que
 * ela fica logo abaixo da faixa, a coluna não aparece.
 */
export function JornadaDoAlbum({
  jornada,
  albumId,
}: {
  jornada: JornadaLida
  albumId: string
}) {
  const { proximo, seguinte, contados, total } = jornada
  // Na vez deste disco, o que vem é o seguinte; em outro, o da vez.
  const daVez = proximo?.id === albumId
  const vem = daVez ? seguinte : proximo
  const paraAJornada = enderecoDaAba(jornada.artistaId, 'jornada')

  if (!vem)
    return (
      <ColunaDaJornada
        estados={jornada.estados}
        rotulo={`Jornada: ${jornada.ouvidos} de ${total} discos ouvidos`}
        className="max-[760px]:hidden"
      >
        <Link to={paraAJornada} className={LINK}>
          {daVez ? 'O último que falta' : 'Jornada completa'}
        </Link>
      </ColunaDaJornada>
    )
  return (
    <ColunaDaJornada
      titulo={daVez ? 'Depois deste' : 'Próximo da jornada'}
      capa={
        <Capa
          key={vem.id}
          titulo={vem.titulo}
          releaseGroup={vem.id}
          className="w-[120px] max-[1180px]:w-14"
        />
      }
      className="max-[760px]:hidden"
    >
      <Link to={`/album/${vem.id}`} className={LINK}>
        <span className="line-clamp-2">{vem.titulo}</span>
      </Link>
      <p className="mt-1 text-sm text-tinta-suave tabular-nums">
        {[
          anoDe(vem.data),
          `Disco ${contados.findIndex((d) => d.id === vem.id) + 1} de ${total}`,
        ]
          .filter((parte) => parte !== null)
          .join(' · ')}
      </p>
    </ColunaDaJornada>
  )
}
