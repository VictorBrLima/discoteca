import type { ReactNode } from 'react'

/** Uma coleção sem nada: o que falta e como começar. */
export function Vazio({
  titulo,
  texto,
  children,
}: {
  titulo: string
  texto: string
  children?: ReactNode
}) {
  return (
    <div className="max-w-[60ch]">
      <h2 className="tipo-titulo">{titulo}</h2>
      <p className="mt-2 text-tinta-suave">{texto}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  )
}
