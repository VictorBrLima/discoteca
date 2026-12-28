// A fila de ações de uma lista, de faixas ou de discos: adicionar, copiar,
// ranking e publicar. Renomear e apagar ficam no alto da tela (decisão 0092).

import type { ReactNode } from 'react'
import type { Lista } from '../../dados/banco'
import { BotaoPublicar } from '../comunidade/BotaoPublicar'
import { BotaoRanking } from './BotaoRanking'

export function AcoesDaLista({
  lista,
  vazia,
  principal,
  copiar,
  children,
}: {
  lista: Lista
  /** Sem nada dentro, não há o que copiar nem publicar. */
  vazia: boolean
  /** O que a lista mais pede, antes das outras; também com ela vazia. */
  principal?: ReactNode
  copiar: ReactNode
  /** As ações que só uma das listas tem, depois de publicar. */
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {principal}
      {!vazia && copiar}
      <BotaoRanking lista={lista} />
      {!vazia && (
        <>
          <BotaoPublicar
            tipo="lista"
            origemId={lista.id}
            sobre={`a lista ${lista.nome}`}
            className="px-3"
          />
          {children}
        </>
      )}
    </div>
  )
}
