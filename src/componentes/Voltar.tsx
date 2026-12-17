import { Link, useNavigate } from 'react-router'
import { useCaminho } from './caminho'

const CLASSES =
  'inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-md border border-contorno/60 py-0 pr-3.5 pl-2 text-sm font-semibold text-tinta no-underline transition-colors hover:bg-superficie'

function Seta() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="size-[18px] flex-none fill-none stroke-current"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

/**
 * Voltar do alto de Artista e Álbum (DESIGN.md, Navigation), com o nome da
 * tela de destino. Volta pelo caminho percorrido; quem entrou direto volta
 * ao Início, a tela de cima do Artista.
 */
export function Voltar() {
  const { anterior } = useCaminho()
  const navegar = useNavigate()

  if (!anterior)
    return (
      <Link to="/" aria-label="Voltar para Início" className={CLASSES}>
        <Seta />
        Início
      </Link>
    )

  return (
    <button
      type="button"
      onClick={() => void navegar(-1)}
      aria-label={
        anterior.titulo ? `Voltar para ${anterior.titulo}` : undefined
      }
      className={CLASSES}
    >
      <Seta />
      <span className="truncate">{anterior.titulo ?? 'Voltar'}</span>
    </button>
  )
}
