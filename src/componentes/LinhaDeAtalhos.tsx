import { IconeVisto } from './icones'

export interface Atalho {
  /** O id do título do trecho. */
  id: string
  nome: string
  resumo: string
  completa?: boolean
}

function ir(id: string) {
  const titulo = document.getElementById(id)
  titulo?.scrollIntoView({ block: 'start' })
  titulo?.focus({ preventScroll: true })
}

/**
 * As décadas (da trilha e do gênero) ou os anos (da década) em linha: cada um
 * leva ao seu trecho da página, e o título do trecho recebe o foco.
 */
export function LinhaDeAtalhos({
  rotulo,
  atalhos,
  contornoForte = false,
  className = '',
}: {
  rotulo: string
  atalhos: readonly Atalho[]
  /** Na mostarda, o contorno a 45% ficaria abaixo de 3:1. */
  contornoForte?: boolean
  className?: string
}) {
  return (
    <nav aria-label={rotulo} className={className}>
      <ol className="-mx-1 flex gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {atalhos.map(({ id, nome, resumo, completa }) => (
          <li key={id} className="flex-none">
            <button
              type="button"
              onClick={() => ir(id)}
              className={`flex min-h-11 flex-col items-start rounded-md border px-3 py-1.5 text-left transition-colors ${
                contornoForte
                  ? 'border-contorno hover:border-tinta'
                  : 'border-contorno/45 hover:border-contorno'
              }`}
            >
              <span className="flex items-center gap-1.5 font-semibold">
                {completa && <IconeVisto className="size-4" />}
                {nome}
              </span>
              <span className="text-xs tabular-nums">{resumo}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
