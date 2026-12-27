import { nomeDaDecada } from '../dominio/trilhas'
import { IconeVisto } from './icones'
import { idDaDecada } from './tituloDaDecada'

function ir(decada: number) {
  const titulo = document.getElementById(idDaDecada(decada))
  titulo?.scrollIntoView({ block: 'start' })
  titulo?.focus({ preventScroll: true })
}

/**
 * As décadas em linha: cada uma leva ao seu trecho da página, da trilha ou do
 * gênero. O título do trecho tem o `idDaDecada` e recebe o foco.
 */
export function LinhaDasDecadas({
  rotulo,
  decadas,
  contornoForte = false,
  className = '',
}: {
  rotulo: string
  decadas: readonly { decada: number; resumo: string; completa?: boolean }[]
  /** Na mostarda, o contorno a 45% ficaria abaixo de 3:1. */
  contornoForte?: boolean
  className?: string
}) {
  return (
    <nav aria-label={rotulo} className={className}>
      <ol className="-mx-1 flex gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {decadas.map(({ decada, resumo, completa }) => (
          <li key={decada} className="flex-none">
            <button
              type="button"
              onClick={() => ir(decada)}
              className={`flex min-h-11 flex-col items-start rounded-md border px-3 py-1.5 text-left transition-colors ${
                contornoForte
                  ? 'border-contorno hover:border-tinta'
                  : 'border-contorno/45 hover:border-contorno'
              }`}
            >
              <span className="flex items-center gap-1.5 font-semibold">
                {completa && <IconeVisto className="size-4" />}
                {nomeDaDecada(decada)}
              </span>
              <span className="text-xs tabular-nums">{resumo}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
