// O que se faz com uma faixa depois do ♥, em toda largura (decisões 0097 e
// 0102): o "···" e a janela da nota e anotação, que ele abre.

import { useRef, useState } from 'react'
import { useAoEntrar } from '../conta/useAoEntrar'
import { useExigirConta } from '../conta/useVisitante'
import type { ItemDeLista, Lista } from '../dados/banco'
import { JanelaDaAnotacao, type PropsDaAnotacao } from './AnotacaoDaFaixa'
import { MenuDaFaixa } from './MenuDaFaixa'

export function AcoesDaFaixa({
  listas,
  itens,
  ...anotacao
}: PropsDaAnotacao & {
  /** As de faixas, em ordem alfabética. */
  listas: readonly Lista[]
  /** Os itens desta faixa, em todas as listas. */
  itens: readonly ItemDeLista[]
}) {
  const exigirConta = useExigirConta()
  const botoes = useRef<HTMLDivElement>(null)
  const [anotando, setAnotando] = useState(false)
  const { faixa, guardadas } = anotacao
  const { gravacaoId } = faixa
  useAoEntrar('anotar', (intencao) => {
    if (intencao.gravacaoId !== gravacaoId) return false
    setAnotando(true)
  })

  function anotar() {
    if (!exigirConta('anotar suas faixas', { tipo: 'anotar', gravacaoId }))
      setAnotando(true)
  }

  return (
    <div ref={botoes} className="contents">
      <MenuDaFaixa
        faixa={faixa}
        listas={listas}
        itens={itens}
        guardada={guardadas[0]}
        aoAnotar={anotar}
      />
      {anotando && (
        <JanelaDaAnotacao
          {...anotacao}
          gatilho={botoes}
          aoFechar={() => setAnotando(false)}
        />
      )}
    </div>
  )
}
