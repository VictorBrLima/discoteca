import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { IconeSeta } from '../../componentes/icones'
import type { TrilhaLida } from '../../dados/consultasDasTrilhas'
import { contarOsDiscos } from '../../dominio/colecoes'
import { discosEmOrdem, resumoDaTrilha } from '../../dominio/trilhas'

function Mosaico({
  trilha,
  className,
}: {
  trilha: TrilhaLida['trilha']
  className: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid grid-cols-2 gap-0.5 ${className}`}
    >
      {discosEmOrdem(trilha)
        .slice(0, 4)
        .map((d) => (
          <Capa
            key={d.albumId}
            titulo={d.titulo}
            releaseGroup={d.albumId}
            className="w-full"
          />
        ))}
    </span>
  )
}

const textoDosOuvidos = ({ total, ouvidos }: TrilhaLida['progresso']) =>
  total === 0
    ? 'Todos os discos tirados'
    : ouvidos === total
      ? 'Trilha completa'
      : `${ouvidos} de ${total} ouvidos`

/** A barra fina e, embaixo, o progresso em palavras. */
function Progresso({ progresso }: { progresso: TrilhaLida['progresso'] }) {
  const { ouvidos, total } = progresso
  return (
    <>
      <span
        aria-hidden="true"
        className="mt-2 mb-1 block h-[5px] overflow-hidden rounded-full bg-linha"
      >
        <span
          className="block h-full bg-sulco-atual"
          style={{ width: total === 0 ? 0 : `${(ouvidos / total) * 100}%` }}
        />
      </span>{' '}
      <span className="block text-sm text-tinta-suave tabular-nums">
        {textoDosOuvidos(progresso)}
      </span>
    </>
  )
}

/** Em duas colunas, no celular (decisão 0093): o mosaico e, embaixo, o nome. */
export function TrilhaEmPe({ lida }: { lida: TrilhaLida }) {
  const { trilha, guardada, progresso } = lida
  return (
    <Link
      to={`/trilhas/${trilha.id}`}
      className="group block rounded-sm no-underline outline-offset-4"
    >
      <Mosaico trilha={trilha} className="w-full" />
      <span className="mt-2.5 block text-[17px] leading-snug font-semibold break-words group-hover:underline">
        {trilha.nome}
      </span>{' '}
      {guardada ? (
        <Progresso progresso={progresso} />
      ) : (
        <span className="block text-sm text-tinta-suave">
          {contarOsDiscos(trilha.discos.length)}
        </span>
      )}
    </Link>
  )
}

/** Uma trilha começada, numa linha. */
export function TrilhaEmLinha({ lida }: { lida: TrilhaLida }) {
  return (
    <Link
      to={`/trilhas/${lida.trilha.id}`}
      className="group flex items-center gap-4 py-3 no-underline"
    >
      <Mosaico trilha={lida.trilha} className="w-18 flex-none" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold break-words group-hover:underline">
          {lida.trilha.nome}
        </span>{' '}
        <Progresso progresso={lida.progresso} />
      </span>
      <IconeSeta className="size-5 flex-none rotate-180 text-tinta-suave" />
    </Link>
  )
}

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
  return (
    <Link
      to={`/trilhas/${trilha.id}`}
      className="group grid h-full grid-cols-[112px_minmax(0,1fr)] items-start gap-4 rounded-md border border-contorno/45 p-4 no-underline transition-colors hover:border-tinta hover:bg-superficie max-[480px]:grid-cols-[88px_minmax(0,1fr)]"
    >
      <Mosaico trilha={trilha} className="" />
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
            {textoDosOuvidos(progresso)}
          </span>
        )}
      </span>
    </Link>
  )
}
