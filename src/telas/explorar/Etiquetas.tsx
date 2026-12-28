import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { generoPeloId } from '../../dados/explorar'
import { nomeDoGenero } from '../../dominio/generos'

/** Os nomes de gêneros e décadas como links em contorno. */
export function Etiquetas({
  rotulo,
  children,
}: {
  rotulo: string
  children: ReactNode
}) {
  return (
    <ul aria-label={rotulo} className="flex flex-wrap gap-2.5">
      {children}
    </ul>
  )
}

export function Etiqueta({
  para,
  nome,
  className,
}: {
  para: string
  nome: string
  className?: string
}) {
  return (
    <li className={className}>
      <Link
        to={para}
        className="inline-flex min-h-11 items-center rounded-md border border-contorno/60 px-3.5 font-semibold no-underline transition-colors hover:border-tinta hover:bg-superficie"
      >
        <span className="first-letter:uppercase inline-block">{nome}</span>
      </Link>
    </li>
  )
}

export function EtiquetaDoGenero({
  id,
  className,
}: {
  id: string
  className?: string
}) {
  const genero = generoPeloId(id)
  return (
    genero && (
      <Etiqueta
        para={`/genero/${id}`}
        nome={nomeDoGenero(genero.nome)}
        className={className}
      />
    )
  )
}
