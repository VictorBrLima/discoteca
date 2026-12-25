import { useCallback, useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { ErroDaCorrecao, type ServicoDeCorrecoes } from '../../conta/correcoes'
import { useAcaoNasCorrecoes } from '../../conta/useCorrecoes'

/** Um botão das Correções: faz, recarrega e avisa; nunca lança. */
export function useFazer() {
  const agir = useAcaoNasCorrecoes()
  const avisar = useAvisar()
  const [ocupado, setOcupado] = useState(false)
  const fazer = useCallback(
    async (acao: (s: ServicoDeCorrecoes) => Promise<void>, feito: string) => {
      setOcupado(true)
      try {
        await agir(acao)
        avisar({ texto: feito })
      } catch (erro) {
        avisar({ texto: textoDaFalha(erro) })
      } finally {
        setOcupado(false)
      }
    },
    [agir, avisar],
  )
  return { fazer, ocupado }
}

function textoDaFalha(erro: unknown): string {
  switch (erro instanceof ErroDaCorrecao && erro.motivo) {
    case 'ja-decidida':
      return 'Outra pessoa já respondeu a esta sugestão.'
    case 'sem-permissao':
      return 'Você não tem mais permissão para isso.'
    default:
      return 'Não deu para guardar. Tente de novo.'
  }
}
