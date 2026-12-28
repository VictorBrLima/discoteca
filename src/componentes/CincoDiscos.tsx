import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { RetratoDeAlbum } from '../dados/banco'
import { Capa } from './Capa'

/** Os cinco discos de uma pessoa, no Perfil e na página pública dela. */
export function CincoDiscos({
  discos,
  children,
}: {
  discos: readonly RetratoDeAlbum[]
  /** Depois dos discos: as vagas, no Perfil. */
  children?: ReactNode
}) {
  return (
    <ol className="grid grid-cols-5 gap-4 max-[480px]:grid-cols-3">
      {discos.map((d) => (
        <li key={d.albumId} className="relative min-w-0">
          <Capa titulo={d.titulo} releaseGroup={d.albumId} className="w-full" />
          <Link
            to={`/album/${d.albumId}`}
            className="mt-2 line-clamp-2 font-semibold break-words no-underline after:absolute after:inset-0 hover:text-destaque"
          >
            {d.titulo}
          </Link>
          <span className="line-clamp-2 text-sm break-words text-tinta-suave">
            {d.artista}
          </span>
        </li>
      ))}
      {children}
    </ol>
  )
}
