import { useId, useState } from 'react'
import { LINK } from './estilos'

/** A partir daqui, a resenha abre recolhida. */
const CARACTERES = 600
const LINHAS = 8

/**
 * Uma resenha inteira. Sem limite de tamanho (decisão 0058), a longa abre
 * recolhida, para não empurrar o resto da tela, com o Ler mais.
 */
export function TextoDaResenha({
  texto,
  className = '',
}: {
  texto: string
  className?: string
}) {
  const id = useId()
  const [aberta, setAberta] = useState(false)
  const longa = texto.length > CARACTERES || texto.split('\n').length > LINHAS
  return (
    <div className={className}>
      <p
        id={id}
        className={`max-w-[62ch] break-words whitespace-pre-line ${longa && !aberta ? 'line-clamp-6' : ''}`}
      >
        {texto}
      </p>
      {longa && (
        <button
          type="button"
          aria-expanded={aberta}
          aria-controls={id}
          onClick={() => setAberta(!aberta)}
          className={`${LINK} min-h-11 font-semibold`}
        >
          {aberta ? 'Ler menos' : 'Ler mais'}
        </button>
      )}
    </div>
  )
}
