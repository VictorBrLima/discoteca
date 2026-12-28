import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import type { RetratoDeAlbum } from '../../dados/banco'

/** Um disco de uma lista (decisão 0065): o lugar, a capa e o nome num link. */
export function LinhaDoDisco({
  disco,
  lugar,
  children,
  ...resto
}: {
  disco: RetratoDeAlbum
  /** A partir de 1. */
  lugar: number
  /** Os botões da linha. */
  children?: ReactNode
} & ComponentProps<'li'>) {
  return (
    <li
      {...resto}
      className="flex min-h-16 items-center gap-2 border-linha/60 not-first:border-t"
    >
      <Link
        to={`/album/${disco.albumId}`}
        className="group flex min-w-0 flex-1 items-center gap-3 rounded-sm py-2 no-underline -outline-offset-2"
      >
        {/* O <ol> já diz o lugar ao leitor de tela. */}
        <span
          aria-hidden="true"
          className="w-8 flex-none max-[480px]:w-5 text-right font-cartaz text-xl font-extrabold text-tinta-suave tabular-nums"
        >
          {lugar}
        </span>
        <Capa
          titulo={disco.titulo}
          releaseGroup={disco.albumId}
          className="size-14 max-[480px]:size-11"
        />
        <span className="min-w-0">
          <span className="block leading-snug font-semibold break-words group-hover:underline">
            {disco.titulo}
          </span>{' '}
          <span className="block text-sm break-words text-tinta-suave">
            {disco.artista}
            {disco.ano !== null && ` · ${disco.ano}`}
          </span>
        </span>
      </Link>
      {children && <div className="flex flex-none">{children}</div>}
    </li>
  )
}
