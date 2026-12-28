import { useEffect, useRef, useState } from 'react'

/**
 * Uma linha que some leva o foco junto: ele passa à primeira ação da linha
 * vizinha (`data-faixa`) ou, sem nenhuma, ao título da tela.
 */
export function useFocoNaVizinha(idDoTitulo: string) {
  const linhas = useRef<HTMLDivElement>(null)
  const [alvo, setAlvo] = useState<{ id: string | undefined }>()
  useEffect(() => {
    if (!alvo) return
    const linha =
      alvo.id &&
      linhas.current?.querySelector<HTMLElement>(`[data-faixa="${alvo.id}"]`)
    const elemento = linha
      ? // Numa lista, a alça vem antes do X: quem tira em série quer o X.
        (linha.querySelector<HTMLElement>('[data-tirar]') ??
        linha.querySelector<HTMLElement>('button'))
      : document.getElementById(idDoTitulo)
    elemento?.focus()
  }, [alvo, idDoTitulo])

  return {
    linhas,
    /** Depois de tirar a faixa: a seguinte na ordem da tela, ou a anterior. */
    focarVizinha<T extends { id: string }>(emOrdem: readonly T[], tirada: T) {
      const i = emOrdem.indexOf(tirada)
      setAlvo({ id: (emOrdem[i + 1] ?? emOrdem[i - 1])?.id })
    },
  }
}
