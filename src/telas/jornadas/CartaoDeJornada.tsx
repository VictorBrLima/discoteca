import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import type { RetratoDeAlbum } from '../../dados/banco'

export const GRADE_DE_JORNADAS =
  'grid grid-cols-2 gap-4 max-[760px]:grid-cols-1'

/** Uma jornada numa grade: as quatro primeiras capas, o nome e duas linhas. */
export function CartaoDeJornada({
  para,
  nome,
  discos,
  meta,
  pe,
}: {
  para: string
  nome: string
  /** Na ordem da jornada. */
  discos: readonly RetratoDeAlbum[]
  meta: string
  /** A última linha, em destaque. */
  pe: string
}) {
  return (
    <Link
      to={para}
      className="group grid h-full grid-cols-[112px_minmax(0,1fr)] items-start gap-4 rounded-md border border-contorno/45 p-4 no-underline transition-colors hover:border-tinta hover:bg-superficie max-[480px]:grid-cols-[88px_minmax(0,1fr)]"
    >
      <span aria-hidden="true" className="grid grid-cols-2 gap-0.5">
        {discos.slice(0, 4).map((d) => (
          <Capa
            key={d.albumId}
            titulo={d.titulo}
            releaseGroup={d.albumId}
            className="w-full"
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-2 tipo-titulo break-words group-hover:text-destaque">
          {nome}
        </span>{' '}
        <span className="mt-1 text-sm break-words text-tinta-suave">
          {meta}
        </span>{' '}
        <span className="mt-2 text-sm font-semibold break-words tabular-nums">
          {pe}
        </span>
      </span>
    </Link>
  )
}
