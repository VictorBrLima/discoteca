import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  DIALOGO,
} from '../../componentes/estilos'

/** Recusar, desfazer e tirar do ar pedem um porquê, que a pessoa vai ler. */
export function PedirMotivo({
  titulo,
  texto,
  confirmar,
  aoConfirmar,
  aoFechar,
}: {
  titulo: string
  texto: string
  confirmar: string
  /** O diálogo fecha depois; uma falha é avisada por quem o abriu. */
  aoConfirmar: (motivo: string) => Promise<void>
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!motivo.trim()) return
    setOcupado(true)
    await aoConfirmar(motivo.trim())
    dialogo.current?.close()
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className={DIALOGO}
    >
      <form onSubmit={(e) => void enviar(e)}>
        <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
          {titulo}
        </h2>
        <p id={`${id}-texto`} className="mt-2 text-tinta-suave">
          {texto}
        </p>
        <label htmlFor={`${id}-motivo`} className="mt-4 block tipo-rotulo">
          Motivo
        </label>
        <textarea
          id={`${id}-motivo`}
          rows={3}
          maxLength={500}
          required
          aria-describedby={`${id}-texto`}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          className="mt-2 w-full rounded-md border border-contorno bg-fundo px-3 py-2 focus:border-destaque"
        />
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={ocupado || !motivo.trim()}
            className={BOTAO_PRIMARIO}
          >
            {confirmar}
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => dialogo.current?.close()}
            className={BOTAO_SECUNDARIO}
          >
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  )
}
