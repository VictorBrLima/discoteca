// Apagar a lista, no alto da tela, à direita (decisão 0092). Não pede
// confirmação, porque tem Desfazer.

import { useNavigate } from 'react-router'
import { useAvisar } from '../../componentes/avisos'
import type { Lista } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'

const LISTAS = '/listas'
/** Some a lista inteira, e a tela muda: o Desfazer fica mais tempo. */
const DURACAO_AO_APAGAR = 10_000

export function ApagarLista({
  lista,
  aoApagar,
}: {
  lista: Lista
  aoApagar: (apagando: boolean) => void
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const navegar = useNavigate()

  async function apagar() {
    aoApagar(true)
    try {
      const desfazer = await registro.apagarLista(lista.id)
      // Substitui o endereço: o Voltar não leva a uma lista que não existe.
      void navegar(LISTAS, { replace: true })
      avisar({
        texto: `Lista ${lista.nome} apagada.`,
        desfazer,
        // Os avisos de antes, da lista e das faixas dela, já não valem.
        muda: [`lista:${lista.id}`, 'faixa-na-lista'],
        duracao: DURACAO_AO_APAGAR,
      })
    } catch {
      aoApagar(false)
      avisar({ texto: 'Não deu para apagar a lista. Tente de novo.' })
    }
  }

  return (
    <button
      type="button"
      onClick={() => void apagar()}
      className="inline-flex min-h-11 flex-none items-center rounded-md border border-erro px-4 tipo-rotulo text-erro transition-colors hover:bg-superficie"
    >
      Apagar lista
    </button>
  )
}
