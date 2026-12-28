import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import type { FaixaParaGuardar } from '../../dados/registro'
import { LugarNaLista } from './LugarNaLista'

/** O álbum na edição em que a faixa foi guardada, com ela destacada. */
function enderecoDaFaixa(faixa: FaixaParaGuardar): string {
  const busca = new URLSearchParams({
    edicao: faixa.edicaoId,
    faixa: faixa.gravacaoId,
  })
  return `/album/${faixa.albumId}?${busca}`
}

/** Uma faixa guardada: a capa, o título e o disco num link, e as ações. */
export function LinhaDaColecao({
  faixa,
  comArtista = false,
  lugar,
  ranking,
  children,
  ...resto
}: {
  faixa: FaixaParaGuardar
  /** Fora de um grupo do artista, a linha diz quem é. */
  comArtista?: boolean
  /** Numa lista, a posição, a partir de 1. */
  lugar?: number
  /** A lista é um ranking (decisão 0092). */
  ranking?: boolean
  /** Os botões da linha. */
  children: ReactNode
} & ComponentProps<'li'>) {
  const { titulo, album } = faixa.retrato
  return (
    <li
      {...resto}
      className="flex min-h-14 items-center gap-2 border-linha/60 not-first:border-t"
    >
      <Link
        to={enderecoDaFaixa(faixa)}
        className="group flex min-w-0 flex-1 items-center gap-3 rounded-sm py-2 no-underline -outline-offset-2"
      >
        {lugar !== undefined && (
          <LugarNaLista lugar={lugar} ranking={ranking} />
        )}
        <Capa
          titulo={album.titulo}
          releaseGroup={album.albumId}
          className="size-10"
        />
        <span className="min-w-0">
          <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
            {titulo}
          </span>{' '}
          <span className="line-clamp-2 text-sm break-words text-tinta-suave">
            {comArtista && `${album.artista} · `}
            {album.titulo}
            {album.ano !== null && ` · ${album.ano}`}
          </span>
        </span>
      </Link>
      <div className="flex flex-none">{children}</div>
    </li>
  )
}
