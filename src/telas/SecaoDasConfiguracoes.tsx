import type { ReactNode } from 'react'

/**
 * Uma seção de uma aba das Configurações (decisão 0083): o título à esquerda
 * e os controles à direita, com um filete entre uma seção e outra. Até 1000px,
 * o título fica acima.
 */
export function SecaoDasConfiguracoes({
  id,
  titulo,
  children,
}: {
  /** O id do título, que dá nome à seção. */
  id: string
  titulo: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid grid-cols-[minmax(0,16rem)_minmax(0,60ch)] gap-x-12 gap-y-4 border-linha py-10 not-first:border-t max-[1000px]:grid-cols-[minmax(0,60ch)] max-[760px]:py-8"
    >
      <h2 id={id} className="tipo-headline break-words">
        {titulo}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
