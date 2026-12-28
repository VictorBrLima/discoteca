import { useEffect, useRef, useState } from 'react'
import { LIMITES_DA_JORNADA } from '../../dominio/jornadasProprias'

/** Por que este disco: o texto, que vira campo ao tocar. */
export function MotivoDoDisco({
  titulo,
  motivo,
  aoEscrever,
}: {
  titulo: string
  motivo: string
  aoEscrever: (motivo: string) => void
}) {
  const [texto, setTexto] = useState<string>()
  const botao = useRef<HTMLButtonElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const focarOBotao = useRef(false)
  const aberto = texto !== undefined

  useEffect(() => {
    if (aberto) {
      const fim = campo.current?.value.length ?? 0
      campo.current?.focus()
      campo.current?.setSelectionRange(fim, fim)
    } else if (focarOBotao.current) {
      focarOBotao.current = false
      botao.current?.focus()
    }
  }, [aberto])

  if (!aberto)
    return (
      <button
        ref={botao}
        type="button"
        aria-label={
          motivo
            ? `Mudar o motivo de ${titulo}: ${motivo}`
            : `Escrever por que ${titulo}`
        }
        onClick={() => setTexto(motivo)}
        className={`mt-1 min-h-11 w-full py-1.5 text-left text-sm break-words transition-colors ${
          motivo
            ? 'text-tinta hover:underline'
            : 'text-tinta-suave underline decoration-contorno underline-offset-4 hover:text-tinta'
        }`}
      >
        {motivo || 'Escrever por que este disco'}
      </button>
    )
  return (
    <textarea
      ref={campo}
      aria-label={`Por que ${titulo}`}
      placeholder="Por que este disco?"
      rows={3}
      maxLength={LIMITES_DA_JORNADA.motivo}
      value={texto}
      // A cada tecla: Guardar com o campo aberto leva o que está escrito.
      onChange={(e) => {
        setTexto(e.target.value)
        aoEscrever(e.target.value)
      }}
      onBlur={() => setTexto(undefined)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== 'Escape') return
        e.preventDefault()
        focarOBotao.current = true
        setTexto(undefined)
      }}
      className="mt-2 w-full resize-none rounded-md border border-contorno bg-fundo px-3 py-2 placeholder:text-tinta-suave focus:border-destaque"
    />
  )
}
