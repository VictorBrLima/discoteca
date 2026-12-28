// A página inicial sem conta chega à parte (decisão 0071): quem tem conta não
// a baixa. O topo e a página vêm juntos, num arquivo só.

import { lazy } from 'react'

const carregar = () => import('./pagina')

export const Apresentacao = lazy(async () => ({
  default: (await carregar()).Apresentacao,
}))

export const TopoDaApresentacao = lazy(async () => ({
  default: (await carregar()).TopoDaApresentacao,
}))

/** Baixa antes de saber se há alguém dentro; se falhar, a tela tenta de novo. */
export function adiantarApresentacao(): void {
  carregar().catch(() => undefined)
}
