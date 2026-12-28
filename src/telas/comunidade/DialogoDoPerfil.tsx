// Na primeira publicação, a pessoa escolhe o @ (Fase 9, docs/fase-9.md): é
// por ele que os outros a acham. Nome e foto vêm da conta.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
  DIALOGO,
} from '../../componentes/estilos'
import { IconeAlerta } from '../../componentes/icones'
import {
  ErroDaComunidade,
  FORMATO_DO_ARROBA,
  sugerirArroba,
  type Perfil,
} from '../../conta/comunidade'
import { useConta } from '../../conta/useConta'

export function DialogoDoPerfil({
  criar,
  confirmar = 'Guardar e publicar',
  aoCriar,
  aoFechar,
}: {
  criar: (dados: Omit<Perfil, 'id'>) => Promise<Perfil>
  /** O botão diz o que vem depois do @. */
  confirmar?: string
  aoCriar: (perfil: Perfil) => void
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const usuario = useConta()?.usuario
  const [arroba, setArroba] = useState(() =>
    sugerirArroba(usuario?.nome ?? usuario?.email ?? ''),
  )
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const limpo = arroba.trim().replace(/^@/, '').toLowerCase()
    if (!FORMATO_DO_ARROBA.test(limpo)) {
      setErro('Use de 3 a 20 letras sem acento, números ou _.')
      return
    }
    setOcupado(true)
    setErro(null)
    try {
      const perfil = await criar({
        arroba: limpo,
        nome: usuario?.nome,
        foto: usuario?.foto,
      })
      dialogo.current?.close()
      aoCriar(perfil)
    } catch (e) {
      setErro(
        e instanceof ErroDaComunidade && e.motivo === 'arroba-em-uso'
          ? 'Esse @ já é de alguém. Escolha outro.'
          : 'Não deu para guardar. Tente de novo.',
      )
    } finally {
      setOcupado(false)
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className={DIALOGO}
    >
      <form onSubmit={enviar} noValidate>
        <h2 id={`${id}-titulo`} className="tipo-titulo">
          Escolha o seu @
        </h2>
        <p className="mt-2 text-tinta-suave">
          É por ele que as pessoas acham você na comunidade. Só o que você
          publicar aparece lá.
        </p>
        <label htmlFor={`${id}-arroba`} className="mt-5 block tipo-rotulo">
          Seu @
        </label>
        <div className="relative mt-2">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-tinta-suave"
          >
            @
          </span>
          <input
            id={`${id}-arroba`}
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={21}
            value={arroba}
            onChange={(e) => setArroba(e.target.value)}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? `${id}-erro` : undefined}
            className={`${CAMPO} pl-7`}
          />
        </div>
        {erro && (
          <p
            id={`${id}-erro`}
            role="alert"
            className="mt-3 flex items-start gap-2 font-semibold"
          >
            <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
            {erro}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={ocupado} className={BOTAO_PRIMARIO}>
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
