// Copiar uma lista como texto, um item por linha (história 77).

import { useAvisar } from '../../componentes/avisos'
import { IconeCopiar } from '../../componentes/icones'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'

export function BotaoCopiar({
  texto,
  aviso,
}: {
  texto: string
  /** "12 faixas copiadas." */
  aviso: string
}) {
  const avisar = useAvisar()

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      avisar({ texto: aviso })
    } catch {
      avisar({ texto: 'O navegador não deixou copiar. Tente de novo.' })
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copiar()}
      className={BOTAO_SECUNDARIO}
    >
      <IconeCopiar className="size-[18px]" />
      Copiar
    </button>
  )
}
