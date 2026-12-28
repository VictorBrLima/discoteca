import { Link, useNavigate } from 'react-router'
import { useCaminho } from './caminho'

const CLASSES =
  // Com a área extra, o alvo de toque tem 44px de altura.
  'relative inline-flex min-h-10 max-[760px]:min-h-11 max-w-full items-center gap-1.5 rounded-md border border-contorno/60 py-0 pr-3.5 pl-2 text-sm font-semibold text-tinta no-underline transition-colors after:absolute after:inset-x-0 after:-inset-y-[3px] max-[760px]:after:inset-y-0 hover:bg-superficie'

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
 * Voltar do alto das telas de dentro (DESIGN.md, Navigation), com o nome da
 * tela de destino. Volta pelo caminho percorrido; quem entrou direto volta
 * à tela de cima: do Álbum, o Artista; do Artista, o Início; das Novidades,
 * da Comunidade e da lista de Trilhas, o Explorar; da Pessoa, a Comunidade.
 */
export function Voltar({
  acima = { para: '/', nome: 'Início' },
  soSetaNoCelular = false,
  sobreACapa = false,
}: {
  /** null enquanto a tela de cima não se sabe: o botão só guarda o lugar. */
  acima?: { para: string; nome: string } | null
  /** Na faixa curta do celular, só a seta; o nome acessível não muda. */
  soSetaNoCelular?: boolean
  /** No celular, por cima da capa do disco: com fundo, para se ler. */
  sobreACapa?: boolean
}) {
  const { anterior } = useCaminho()
  const navegar = useNavigate()

  const classes = `${CLASSES} ${soSetaNoCelular ? 'max-[760px]:size-11 max-[760px]:justify-center max-[760px]:px-0' : ''} ${sobreACapa ? 'max-[760px]:border-contorno max-[760px]:bg-superficie' : ''}`
  const nome = `truncate ${soSetaNoCelular ? 'max-[760px]:hidden' : ''}`

  if (!anterior) {
    if (!acima) return <div className="h-10 max-[760px]:h-11" />
    return (
      <Link
        to={acima.para}
        aria-label={`Voltar para ${acima.nome}`}
        className={classes}
      >
        <Seta />
        <span className={nome}>{acima.nome}</span>
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={() => void navegar(-1)}
      aria-label={anterior.titulo ? `Voltar para ${anterior.titulo}` : 'Voltar'}
      className={classes}
    >
      <Seta />
      <span className={nome}>{anterior.titulo ?? 'Voltar'}</span>
    </button>
  )
}
