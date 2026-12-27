import type { Favorita } from '../dados/banco'
import { useAoEntrar } from '../conta/useAoEntrar'
import { useExigirConta } from '../conta/useVisitante'
import { useRegistro } from '../dados/contextoBanco'
import type { FaixaParaGuardar } from '../dados/registro'
import { useAvisar } from './avisos'

/**
 * Dá ou tira o ♥; `dadas` são os ♥ que a faixa já tem. A resposta diz se a
 * mudança foi guardada.
 */
export function useAlternarFavorita() {
  const registro = useRegistro()
  const avisar = useAvisar()
  const exigirConta = useExigirConta()

  const alternar = async (
    faixa: FaixaParaGuardar,
    dadas: readonly Favorita[] | undefined,
  ): Promise<boolean> => {
    if (
      exigirConta('guardar suas faixas favoritas', { tipo: 'favorita', faixa })
    )
      return false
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

  // Dar o ♥ de novo a quem já o tinha não muda nada.
  useAoEntrar('favorita', ({ faixa }) => {
    void alternar(faixa, undefined)
  })

  return alternar
}
