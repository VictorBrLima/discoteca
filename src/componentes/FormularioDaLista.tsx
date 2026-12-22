// O nome de uma lista, para criar ou renomear (história 78): o mesmo campo no
// + das faixas, na aba Listas e na tela da lista. Quem o usa decide o que
// fazer com o nome; aqui ficam o foco, a mensagem de recusa e o Esc.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { IconeAlerta } from './icones'

export function FormularioDaLista({
  acao,
  inicial = '',
  aoEnviar,
  aoCancelar,
}: {
  /** O texto do botão: Criar ou Salvar. */
  acao: string
  inicial?: string
  /** Devolve a mensagem de erro, se o nome não foi guardado. */
  aoEnviar: (nome: string) => Promise<string | undefined>
  /** Com ela, o formulário tem Cancelar e fecha com Esc. */
  aoCancelar?: () => void
}) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [nome, setNome] = useState(inicial)
  const [erro, setErro] = useState<string>()

  useEffect(() => {
    campo.current?.focus()
    campo.current?.select()
  }, [])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const recusa = await aoEnviar(nome)
    if (!recusa) return
    setErro(recusa)
    campo.current?.focus()
  }

  return (
    <form
      noValidate
      onSubmit={(evento) => void enviar(evento)}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') aoCancelar?.()
      }}
      className="grid max-w-[30rem] grid-cols-[minmax(0,1fr)] gap-2"
    >
      <label htmlFor={id} className="text-sm font-semibold">
        Nome da lista
      </label>
      {/* Antes do campo: embaixo, em tela estreita, os botões que quebram a
          linha ficariam entre os dois. */}
      {erro && (
        <p
          id={`${id}-erro`}
          role="alert"
          className="flex items-start gap-2 text-sm font-semibold text-erro"
        >
          <IconeAlerta className="size-5 flex-none" />
          <span className="min-w-0">{erro}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          ref={campo}
          id={id}
          type="text"
          autoComplete="off"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          aria-invalid={erro !== undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className={`h-11 w-full min-w-0 flex-[1_1_9rem] rounded-md bg-fundo px-3 ${erro ? 'border-2 border-erro' : 'border border-contorno focus:border-destaque'}`}
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-md bg-primario px-4 text-sm font-semibold text-primario-tinta transition-colors hover:bg-primario-hover"
        >
          {acao}
        </button>
        {aoCancelar && (
          <button
            type="button"
            onClick={aoCancelar}
            className="inline-flex min-h-11 items-center rounded-md px-4 text-sm font-semibold transition-colors hover:bg-superficie"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
