import { useCallback, useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { ErroDaCorrecao, type ServicoDeCorrecoes } from '../../conta/correcoes'
import type { ServicoDaConversa } from '../../conta/conversa'
import { useAcaoNasCorrecoes } from '../../conta/useCorrecoes'
import type { ServicoDeJornadas } from '../../conta/jornadas'
import { useAcaoNaConversa } from '../comunidade/useConversa'
import { useAcaoNasJornadas } from '../jornadas/useJornadasPublicas'

/** Um botão das Correções: faz, recarrega e avisa; nunca lança. */
export const useFazer = () =>
  useFazerCom<ServicoDeCorrecoes>(useAcaoNasCorrecoes())

/** O mesmo para um comentário denunciado. */
export const useFazerNaConversa = () =>
  useFazerCom<ServicoDaConversa>(useAcaoNaConversa())

/** E para uma jornada denunciada. */
export const useFazerNasJornadas = () =>
  useFazerCom<ServicoDeJornadas>(useAcaoNasJornadas())

function useFazerCom<S>(
  agir: (acao: (s: S) => Promise<void>) => Promise<void>,
) {
  const avisar = useAvisar()
  const [ocupado, setOcupado] = useState(false)
  const fazer = useCallback(
    async (acao: (s: S) => Promise<void>, feito: string) => {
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
