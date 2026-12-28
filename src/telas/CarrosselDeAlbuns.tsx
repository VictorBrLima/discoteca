import { Link } from 'react-router'
import { Capa } from '../componentes/Capa'
import { Carrossel } from '../componentes/Carrossel'
import { Esqueleto } from '../componentes/Esqueleto'

export interface AlbumDaLista {
  id: string
  titulo: string
  artista: string
  /** "1997", "23 de dezembro", "Da trilha MPB · Anos 70". */
  meta?: string
  posicao?: number
}

/** São três na tela: capas, e não três discos girando ao mesmo tempo. */
export function EsqueletoDoCarrossel() {
  return (
    <>
      <p role="status" className="sr-only">
        Carregando os discos…
      </p>
      <ul aria-hidden="true" className="flex gap-5 overflow-hidden">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="w-36 flex-none">
            <Esqueleto className="aspect-square" />
            <Esqueleto className="mt-3 h-4 w-3/4" />
            <Esqueleto className="mt-2 h-3.5 w-1/2" />
          </li>
        ))}
      </ul>
    </>
  )
}

/** Os discos lado a lado, com a capa; quem usa abre um `@container`. */
export function CarrosselDeAlbuns({
  itens,
  anterior,
  proximo,
}: {
  itens: readonly AlbumDaLista[]
  anterior: string
  proximo: string
}) {
  return (
    <Carrossel anterior={anterior} proximo={proximo}>
      {itens.map((a) => (
        // Quatro e meio à vista; dois e meio abaixo de 48rem; um e meio
        // abaixo de 28rem de coluna.
        <li
          key={a.id}
          className="relative w-[calc((100%-6rem)/4.5)] flex-none snap-start @max-[48rem]:w-[calc((100%-3rem)/2.5)] @max-[28rem]:w-[calc((100%-1.5rem)/1.5)]"
        >
          <span data-ancora-da-seta className="relative block">
            <Capa titulo={a.titulo} releaseGroup={a.id} className="w-full" />
            {a.posicao !== undefined && (
              <span className="absolute top-1.5 left-1.5 rounded-sm bg-fundo/90 px-1.5 text-sm font-semibold tabular-nums">
                {a.posicao}
                <span className="sr-only">º</span>
              </span>
            )}
          </span>
          <Link
            to={`/album/${a.id}`}
            className="mt-3 line-clamp-2 leading-snug font-semibold break-words no-underline after:absolute after:inset-0 hover:underline"
          >
            {a.titulo}
          </Link>
          <p className="line-clamp-2 text-sm break-words text-tinta-suave">
            {a.artista}
          </p>
          {a.meta && (
            <p className="mt-0.5 line-clamp-2 text-sm break-words text-tinta-suave">
              {a.meta}
            </p>
          )}
        </li>
      ))}
    </Carrossel>
  )
}
