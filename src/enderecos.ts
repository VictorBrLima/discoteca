// Os endereços das telas (decisão 0061): sem #, embaixo da base do ambiente
// ("/discoteca/album/<id>"). A rota é o que vem depois da base, com a busca
// ("/album/<id>?aba=critica"). Funções puras: o service worker também as usa.

import type { Ambiente } from './ambiente'

/** "/album/x" vira "/discoteca/album/x". */
export const enderecoDaRota = ({ base }: Ambiente, rota: string): string =>
  base + rota.replace(/^\/+/, '')

/** "/discoteca/album/x?aba=critica" vira "/album/x?aba=critica". */
export function rotaDoEndereco(
  { base }: Ambiente,
  { pathname, search }: { pathname: string; search: string },
): string {
  const rota = pathname.startsWith(base)
    ? pathname.slice(base.length - 1)
    : pathname
  return rota + search
}

/**
 * A rota de um endereço de antes da 0061 ("#/album/x"), que continua em links
 * enviados e nos avisos do servidor; null quando não é um.
 */
export const rotaAntiga = (endereco: string): string | null =>
  endereco.startsWith('#/') ? endereco.slice(1) : null

/**
 * O caminho é deste ambiente? O QA fica dentro do endereço do PRD, então
 * começar com a base não basta.
 */
export function ehDoAmbiente({ base, nome }: Ambiente, pathname: string) {
  if (!pathname.startsWith(base)) return false
  return !(nome === 'prd' && `${pathname}/`.startsWith(`${base}qa/`))
}
