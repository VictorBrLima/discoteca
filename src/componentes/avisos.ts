// Aviso com Desfazer (DESIGN.md): o contexto e o hook. O provedor, que
// desenha o aviso, fica em ProvedorDeAvisos.tsx.

import { createContext, useContext } from 'react'

/** Quanto tempo o aviso fica, em milissegundos. */
export const DURACAO_DO_AVISO = 6000

/**
 * Marca o que o aviso não pode cobrir no celular, em que ele ocupa a largura
 * toda: a página rola o bastante para os dois ficarem à vista (decisão 0084).
 */
export const LIVRE_DO_AVISO = { 'data-livre-do-aviso': '' }

export interface Aviso {
  texto: string
  /** Sem ele, o aviso não tem o botão Desfazer. */
  desfazer?: () => Promise<void>
  /**
   * O que a ação mudou ("nota:<álbum>", "escuta:<id>"). Um aviso novo que
   * muda tudo o que um anterior mudou o substitui: o Desfazer do anterior
   * já não valeria.
   */
  muda?: readonly string[]
  /** Para onde ir a partir do aviso; o aviso com link não sai para dar lugar. */
  link?: { texto: string; href: string; aoAbrir: () => void }
  /** Milissegundos na tela; sem ela, DURACAO_DO_AVISO. */
  duracao?: number
}

export const ContextoAvisos = createContext<((aviso: Aviso) => void) | null>(
  null,
)

/** Mostra um aviso; o app o recebe do <ProvedorDeAvisos>. */
export function useAvisar(): (aviso: Aviso) => void {
  const avisar = useContext(ContextoAvisos)
  if (!avisar) throw new Error('useAvisar precisa estar dentro de <App>.')
  return avisar
}
