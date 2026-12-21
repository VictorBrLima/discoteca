// O ♥ de uma faixa: o mesmo botão e os mesmos avisos no Álbum e em Minhas
// Músicas (história 38).

import type { Favorita } from '../dados/banco'
import { useRegistro } from '../dados/contextoBanco'
import type { FaixaParaGuardar } from '../dados/registro'
import { useAvisar } from './avisos'
import { IconeCoracao } from './icones'

export function CoracaoDaFaixa({
  titulo,
  marcado,
  aoAlternar,
}: {
  titulo: string
  marcado: boolean
  aoAlternar: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={marcado}
      aria-label={`Favoritar ${titulo}`}
      onClick={aoAlternar}
      className={`inline-flex size-11 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada ${marcado ? 'text-coracao' : 'text-tinta-suave hover:text-tinta'}`}
    >
      <IconeCoracao marcado={marcado} />
    </button>
  )
}

/**
 * Dá ou tira o ♥; `dadas` são os ♥ que a faixa já tem. A resposta diz se a
 * mudança foi guardada.
 */
export function useAlternarFavorita() {
  const registro = useRegistro()
  const avisar = useAvisar()

  return async (
    faixa: FaixaParaGuardar,
    dadas: readonly Favorita[] | undefined,
  ): Promise<boolean> => {
    const { titulo } = faixa.retrato
    try {
      const desfazer = dadas
        ? await registro.desfavoritarFaixa(dadas.map((f) => f.id))
        : await registro.favoritarFaixa(faixa)
      avisar({
        texto: dadas
          ? `${titulo} saiu das suas favoritas.`
          : `${titulo} está nas suas favoritas.`,
        desfazer,
        // Um aviso de ♥ de faixa por vez: em série, eles cobririam a lista.
        muda: ['coracao-de-faixa'],
      })
      return true
    } catch {
      avisar({ texto: 'Não deu para guardar o ♥. Tente de novo.' })
      return false
    }
  }
}
