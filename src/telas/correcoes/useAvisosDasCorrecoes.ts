import { useEuNasCorrecoes, useRespostasNovas } from '../../conta/useCorrecoes'
import { contar } from '../../dominio/numeros'
import { useQuantasDenuncias } from '../comunidade/useConversa'

/** O que há de novo nas Correções, cada aviso com a aba dele. */
export function useAvisosDasCorrecoes(): { para: string; texto: string }[] {
  const { data: eu } = useEuNasCorrecoes()
  const respostas = useRespostasNovas()
  const denuncias = useQuantasDenuncias(eu)
  return [
    {
      n: respostas,
      para: '/correcoes',
      um: 'resposta nova às suas correções',
      varios: 'respostas novas às suas correções',
    },
    {
      n: eu?.naFila ?? 0,
      para: '/correcoes/fila',
      um: 'correção na fila',
      varios: 'correções na fila',
    },
    {
      n: eu?.pedidos ?? 0,
      para: '/correcoes/adms',
      um: 'pedido para ser adm',
      varios: 'pedidos para ser adm',
    },
    {
      n: denuncias,
      para: '/correcoes/denuncias',
      um: 'denúncia sem resposta',
      varios: 'denúncias sem resposta',
    },
  ]
    .filter(({ n }) => n > 0)
    .map(({ n, para, um, varios }) => ({ para, texto: contar(n, um, varios) }))
}
