import { ID_DO_CAMPO_DA_BUSCA } from '../../componentes/busca/Busca'

/** As partes da página a que o topo e os saltos levam. */
export type Parte =
  | 'obra'
  | 'abre'
  | 'trilhas'
  | 'comunidade'
  | 'diario'
  | 'spotify'
  | 'perguntas'

/**
 * Leva a uma parte da página e põe o foco no título dela. O endereço e o
 * Voltar ficam como estavam.
 */
export function irParaAParte(
  parte: Parte,
  comportamento: ScrollBehavior = 'instant',
) {
  const secao = document.getElementById(parte)
  secao?.scrollIntoView({ behavior: comportamento, block: 'start' })
  secao?.querySelector('h2')?.focus({ preventScroll: true })
}

/** A busca é a do topo: o botão só leva o foco até ela, que se abre. */
export function abrirABusca() {
  document.getElementById(ID_DO_CAMPO_DA_BUSCA)?.focus({ preventScroll: true })
}

/** Completa "Crie a conta para…" nos botões de criar conta. */
export const PARA_COMECAR_O_DIARIO = 'começar o seu diário'
