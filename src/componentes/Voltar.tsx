import { Link, useNavigate } from 'react-router'
import { useCaminho } from './caminho'

const CLASSES =
  // Com a área extra, o alvo de toque tem 44px de altura.
  'relative inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-md border border-contorno/60 py-0 pr-3.5 pl-2 text-sm font-semibold text-tinta no-underline transition-colors after:absolute after:inset-x-0 after:-inset-y-[3px] hover:bg-superficie'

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
 * à tela de cima: do Álbum, o Artista; do Artista, o Início.
 */
export function Voltar({
  acima = { para: '/', nome: 'Início' },
}: {
  /** null enquanto a tela de cima não se sabe: o botão só guarda o lugar. */
  acima?: { para: string; nome: string } | null
}) {
  const { anterior } = useCaminho()
  const navegar = useNavigate()

  if (!anterior) {
    if (!acima) return <div className="h-10" />
    return (
      <Link
        to={acima.para}
        aria-label={`Voltar para ${acima.nome}`}
        className={CLASSES}
      >
        <Seta />
        <span className="truncate">{acima.nome}</span>
      </Link>
    )
  }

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
