// Os botões de uma faixa, depois do ♥: no computador, o lápis da anotação e o +
// das listas; no celular, um "···" com os dois (decisão 0097). A janela da
// anotação fica aqui, e não no botão que a abriu: virar o aparelho troca os
// botões, e o que a pessoa está escrevendo continua.

import { useRef, useState } from 'react'
import { useAoEntrar } from '../conta/useAoEntrar'
import { useExigirConta } from '../conta/useVisitante'
import type { ItemDeLista, Lista } from '../dados/banco'
import {
  BotaoDaAnotacao,
  JanelaDaAnotacao,
  type PropsDaAnotacao,
} from './AnotacaoDaFaixa'
import { MenuDaFaixa } from './MenuDaFaixa'
import { MenuDeListas } from './MenuDeListas'
import { useCelular } from './useCelular'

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
  const celular = useCelular()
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

  const comuns = { faixa, listas, itens }
  return (
    <div ref={botoes} className="contents">
      {celular ? (
        <MenuDaFaixa {...comuns} guardada={guardadas[0]} aoAnotar={anotar} />
      ) : (
        <>
          <BotaoDaAnotacao
            titulo={faixa.retrato.titulo}
            guardada={guardadas[0]}
            aoAbrir={anotar}
          />
          <MenuDeListas {...comuns} />
        </>
      )}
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
