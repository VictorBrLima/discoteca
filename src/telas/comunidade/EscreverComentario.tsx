// O campo de um comentário ou de uma resposta (decisão 0068). O primeiro pede
// o @, como a primeira publicação.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { ErroDaConversa, LIMITE_DO_COMENTARIO } from '../../conta/conversa'
import { contar } from '../../dominio/numeros'
import { DialogoDoPerfil } from './DialogoDoPerfil'
import { useAcoesDaComunidade, useMeuPerfil } from './useComunidade'

/** A partir daqui, o campo mostra quanto falta. */
const AVISAR_COM = 100

export function EscreverComentario({
  rotulo,
  ajuda,
  confirmar,
  inicio = '',
  focar = false,
  aoEnviar,
  aoCancelar,
}: {
  rotulo: string
  ajuda?: string
  confirmar: string
  /** O texto com que o campo abre: o @ de quem recebe a resposta. */
  inicio?: string
  focar?: boolean
  aoEnviar: (texto: string) => Promise<void>
  aoCancelar?: () => void
}) {
  const id = useId()
  const campo = useRef<HTMLTextAreaElement>(null)
  const [texto, setTexto] = useState(inicio)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string>()
  const [pedindoPerfil, setPedindoPerfil] = useState(false)
  const acoes = useAcoesDaComunidade()
  const { data: perfil } = useMeuPerfil()
  const falta = LIMITE_DO_COMENTARIO - texto.length

  useEffect(() => {
    if (!focar) return
    campo.current?.focus()
    // O cursor depois do @, e não antes.
    campo.current?.setSelectionRange(inicio.length, inicio.length)
  }, [focar, inicio])

  async function enviar() {
    setOcupado(true)
    setErro(undefined)
    try {
      await aoEnviar(texto.trim())
      setTexto('')
    } catch (e) {
      // O texto fica no campo.
      setErro(textoDoErro(e))
    } finally {
      setOcupado(false)
    }
  }

  function aoSubmeter(evento: FormEvent) {
    evento.preventDefault()
    if (ocupado || texto.trim() === '' || perfil === undefined) return
    if (perfil === null) setPedindoPerfil(true)
    else void enviar()
  }

  if (!acoes) return null
  return (
    <>
      <form onSubmit={aoSubmeter}>
        <label htmlFor={`${id}-texto`} className="block tipo-rotulo">
          {rotulo}
        </label>
        <textarea
          ref={campo}
          id={`${id}-texto`}
          rows={3}
          maxLength={LIMITE_DO_COMENTARIO}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          aria-describedby={ajuda ? `${id}-ajuda` : undefined}
          className="mt-2 block [field-sizing:content] max-h-80 min-h-24 w-full rounded-md border border-contorno bg-fundo px-3 py-2 focus:border-destaque"
        />
        {ajuda && (
          <p id={`${id}-ajuda`} className="mt-1.5 text-sm text-tinta-suave">
            {ajuda}
          </p>
        )}
        <p role="status" className="text-sm text-tinta-suave">
          {falta <= AVISAR_COM &&
            `Ainda cabem ${contar(falta, 'caractere', 'caracteres')}.`}
        </p>
        {erro && (
          <p role="alert" className="mt-2 font-semibold">
            {erro}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={ocupado || texto.trim() === '' || perfil === undefined}
            className={
              aoCancelar
                ? `${BOTAO_SECUNDARIO} disabled:opacity-60`
                : `${BOTAO_PRIMARIO} disabled:cursor-default`
            }
          >
            {confirmar}
          </button>
          {aoCancelar && (
            <button
              type="button"
              disabled={ocupado}
              onClick={aoCancelar}
              className={BOTAO_SECUNDARIO}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
      {pedindoPerfil && (
        <DialogoDoPerfil
          criar={acoes.criarPerfil}
          confirmar="Guardar e comentar"
          aoCriar={() => void enviar()}
          aoFechar={() => setPedindoPerfil(false)}
        />
      )}
    </>
  )
}

function textoDoErro(erro: unknown): string {
  switch (erro instanceof ErroDaConversa && erro.motivo) {
    case 'limite':
      return 'São até 20 comentários por hora. Espere um pouco e tente de novo.'
    case 'nao-existe':
      return 'Este comentário não está mais aqui.'
    default:
      return 'Não deu para enviar. Tente de novo.'
  }
}
