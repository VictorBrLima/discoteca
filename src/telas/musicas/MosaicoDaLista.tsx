import { Capa } from '../../componentes/Capa'
import { IconeLista, IconeMusica } from '../../componentes/icones'
import type { RetratoDeAlbum } from '../../dados/banco'
import { capasDoMosaico } from '../../dominio/colecoes'

/** As capas de uma lista (decisão 0090); vazia, o ícone do que vai nela. */
export function MosaicoDaLista({
  discos,
  deDiscos,
  className = '',
}: {
  /** Na ordem da lista, sem repetir. */
  discos: ReadonlyArray<Pick<RetratoDeAlbum, 'albumId' | 'titulo'>>
  deDiscos: boolean
  className?: string
}) {
  const capas = capasDoMosaico(discos)
  if (capas.length === 0) {
    const Icone = deDiscos ? IconeLista : IconeMusica
    return (
      <span
        aria-hidden="true"
        className={`flex aspect-square items-center justify-center rounded-[2px] bg-superficie-elevada text-tinta-suave ${className}`}
      >
        <Icone className="size-1/4" />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`grid aspect-square content-start gap-0.5 ${capas.length > 1 ? 'grid-cols-2' : ''} ${className}`}
    >
      {capas.map((d) => (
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
