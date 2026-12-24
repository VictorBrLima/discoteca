import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import type { TrilhaLida } from '../../dados/consultasDasTrilhas'
import { discosEmOrdem, resumoDaTrilha } from '../../dominio/trilhas'

/**
 * Uma trilha na lista e no Início: quatro capas da trilha em mosaico, o
 * nome, a descrição e o progresso. O cartão inteiro leva à trilha.
 */
export function CartaoDaTrilha({
  lida,
  compacto = false,
}: {
  lida: TrilhaLida
  /** No Início, sem a descrição. */
  compacto?: boolean
}) {
  const { trilha, guardada, progresso } = lida
  const capas = discosEmOrdem(trilha).slice(0, 4)
  return (
    <Link
      to={`/trilhas/${trilha.id}`}
      className="group grid h-full grid-cols-[112px_minmax(0,1fr)] items-start gap-4 rounded-md border border-contorno/45 p-4 no-underline transition-colors hover:border-tinta hover:bg-superficie max-[480px]:grid-cols-[88px_minmax(0,1fr)]"
    >
      <span aria-hidden="true" className="grid grid-cols-2 gap-0.5">
        {capas.map((d) => (
          <Capa
            key={d.albumId}
            titulo={d.titulo}
            releaseGroup={d.albumId}
            className="w-full"
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="tipo-titulo break-words group-hover:text-destaque">
          {trilha.nome}
        </span>
        {!compacto && (
          <span className="mt-1 text-tinta-suave">{trilha.descricao}</span>
        )}
        <span className="mt-1 text-sm text-tinta-suave">
          {resumoDaTrilha(trilha)}
        </span>
        {guardada && (
          <span className="mt-2 text-sm font-semibold tabular-nums">
            {progresso.total === 0
              ? 'Todos os discos tirados'
              : progresso.ouvidos === progresso.total
                ? 'Trilha completa'
                : `${progresso.ouvidos} de ${progresso.total} ouvidos`}
          </span>
        )}
      </span>
    </Link>
  )
}
