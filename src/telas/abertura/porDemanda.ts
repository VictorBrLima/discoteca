// A abertura chega à parte, como a página inicial (decisão 0071): só a baixa
// quem abre o app instalado pela primeira vez.

import { lazy } from 'react'

const carregar = () => import('./Abertura')

export const Abertura = lazy(async () => ({
  default: (await carregar()).Abertura,
}))

/** Baixa antes de saber se há alguém dentro; se falhar, a tela tenta de novo. */
export function adiantarAbertura(): void {
  carregar().catch(() => undefined)
}
