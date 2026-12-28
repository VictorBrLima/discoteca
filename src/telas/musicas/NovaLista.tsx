// Criar uma lista (decisão 0090): o nome e o que vai nela, num diálogo só.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  CAMPO,
} from '../../componentes/estilos'
import { IconeAlerta } from '../../componentes/icones'
import type { Lista } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'
import { textoDaFalha } from '../../dados/registro'

const TIPOS = [
  {
    tipo: 'musicas',
    nome: 'Músicas',
    texto: 'Faixas soltas, de qualquer disco',
  },
  { tipo: 'discos', nome: 'Discos', texto: 'Álbuns inteiros, na sua ordem' },
] as const

/** Montado = aberto, como os outros diálogos. */
export function NovaLista({
  aoCriar,
  aoFechar,
}: {
  aoCriar: (lista: Lista) => void
  aoFechar: () => void
}) {
  const id = useId()
  const registro = useRegistro()
  const dialogo = useRef<HTMLDialogElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<'musicas' | 'discos'>('musicas')
  const [erro, setErro] = useState<string>()
  const criando = useRef(false)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
    campo.current?.focus()
  }, [])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    // Dois toques no Criar não fazem duas listas.
    if (criando.current) return
    criando.current = true
    try {
      const { lista } = await (tipo === 'discos'
        ? registro.criarListaDeDiscos(nome)
        : registro.criarLista(nome))
      aoCriar(lista)
    } catch (falha) {
      criando.current = false
      setErro(textoDaFalha(falha, 'Não deu para criar a lista. Tente de novo.'))
      campo.current?.focus()
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className="m-auto w-[min(520px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)] max-[480px]:p-4"
    >
      <form noValidate onSubmit={(evento) => void enviar(evento)}>
        <h2 id={`${id}-titulo`} className="tipo-titulo">
          Nova lista
        </h2>
        <label htmlFor={`${id}-nome`} className="mt-5 block tipo-rotulo">
          Nome da lista
        </label>
        {erro && (
          <p
            id={`${id}-erro`}
            role="alert"
            className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-erro"
          >
            <IconeAlerta className="size-5 flex-none" />
            <span className="min-w-0">{erro}</span>
          </p>
        )}
        <input
          ref={campo}
          id={`${id}-nome`}
          type="text"
          autoComplete="off"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          aria-invalid={erro !== undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className={`mt-1.5 ${CAMPO}`}
        />
        <fieldset className="mt-5">
          <legend className="tipo-rotulo">O que vai nela</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            {TIPOS.map((t) => (
              <label
                key={t.tipo}
                className="flex cursor-pointer items-start gap-2.5 rounded-md border border-contorno p-3 transition-colors hover:border-tinta has-checked:border-destaque has-checked:bg-superficie-elevada has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-destaque"
              >
                <input
                  type="radio"
                  name={`${id}-tipo`}
                  checked={tipo === t.tipo}
                  onChange={() => setTipo(t.tipo)}
                  aria-describedby={`${id}-${t.tipo}`}
                  aria-label={t.nome}
                  className="mt-0.5 size-[18px] flex-none outline-none"
                />
                <span className="min-w-0">
                  <span className="block leading-snug font-semibold">
                    {t.nome}
                  </span>
                  <span
                    id={`${id}-${t.tipo}`}
                    className="mt-0.5 block text-sm leading-snug text-tinta-suave"
                  >
                    {t.texto}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
          <button type="submit" className={BOTAO_PRIMARIO}>
            Criar e adicionar {tipo === 'discos' ? 'discos' : 'músicas'}
          </button>
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className={BOTAO_FANTASMA}
          >
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  )
}
