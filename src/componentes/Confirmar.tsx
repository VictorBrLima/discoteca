import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { BOTAO_SECUNDARIO } from './estilos'

/** Uma pergunta antes do que não volta atrás. Montado = aberto. */
export function Confirmar({
  titulo,
  children,
  confirmar,
  cancelar,
  aoConfirmar,
  aoFechar,
}: {
  titulo: string
  /** O que vai acontecer. */
  children: ReactNode
  confirmar: string
  cancelar: string
  /** O diálogo fecha depois; uma falha é avisada por quem o abriu. */
  aoConfirmar: () => Promise<void>
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  async function executar() {
    setOcupado(true)
    await aoConfirmar()
    dialogo.current?.close()
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onClose={aoFechar}
      className="m-auto w-[min(460px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)]"
    >
      <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
        {titulo}
      </h2>
      <div id={`${id}-texto`} className="mt-2 text-tinta-suave">
        {children}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={ocupado}
          onClick={() => void executar()}
          className="inline-flex min-h-11 items-center rounded-md bg-primario px-[18px] tipo-rotulo text-primario-tinta transition-colors hover:bg-primario-hover disabled:opacity-60"
        >
          {confirmar}
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => dialogo.current?.close()}
          className={BOTAO_SECUNDARIO}
        >
          {cancelar}
        </button>
      </div>
    </dialog>
  )
}
