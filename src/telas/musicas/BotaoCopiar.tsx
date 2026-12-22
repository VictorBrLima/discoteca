// Copiar as faixas como "Artista — Faixa", uma por linha (história 77).

import { useAvisar } from '../../componentes/avisos'
import { IconeCopiar } from '../../componentes/icones'
import {
  contarAsFaixas,
  textoParaCopiar,
  type FaixaDeColecao,
} from '../../dominio/colecoes'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'

export function BotaoCopiar({
  faixas,
}: {
  /** Na ordem da tela. */
  faixas: readonly FaixaDeColecao[]
}) {
  const avisar = useAvisar()

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoParaCopiar(faixas))
      const quantas = contarAsFaixas(faixas.length)
      avisar({
        texto: `${quantas} ${faixas.length === 1 ? 'copiada' : 'copiadas'}.`,
      })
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
