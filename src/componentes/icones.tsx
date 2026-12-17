// Ícones desenhados no mockup do Selo do vinil (DESIGN.md, Icon): 24px de
// caixa, traço de 1,6. Decorativos: quem os usa dá o nome acessível.

import type { ReactNode } from 'react'

function Icone({
  children,
  className = 'size-5',
  preenchido = false,
}: {
  children: ReactNode
  className?: string
  preenchido?: boolean
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`flex-none ${preenchido ? 'fill-current' : 'fill-none'} stroke-current ${className}`}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export const CAMINHO_DA_ESTRELA =
  'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z'

export function IconeCoracao({
  marcado,
  className,
}: {
  marcado: boolean
  className?: string
}) {
  return (
    <Icone className={className} preenchido={marcado}>
      <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
    </Icone>
  )
}

export function IconeMais({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 5v14M5 12h14" />
    </Icone>
  )
}

export function IconeNovamente({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" />
    </Icone>
  )
}

export function IconeEditar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4.5 19.5l1-4L15.7 5.3a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L8.5 18.5z" />
    </Icone>
  )
}

export function IconeAbrir({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="m6 9 6 6 6-6" />
    </Icone>
  )
}

export function IconeVisto({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icone>
  )
}
