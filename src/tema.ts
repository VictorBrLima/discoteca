// A aparência (DESIGN.md, Cores): o tema do aparelho ou o que a pessoa
// escolheu. A escolha é deste aparelho, como o tema dele, e por isso fica no
// localStorage: não entra no backup nem na sincronização. O index.html põe o
// `data-tema` antes da primeira pintura; aqui ele acompanha as mudanças.

import { useSyncExternalStore } from 'react'

export type EscolhaDeTema = 'aparelho' | 'claro' | 'escuro'

/** O mesmo nome do script do index.html. */
export const CHAVE_DO_TEMA = 'discoteca-tema'
const CLARO = '(prefers-color-scheme: light)'
/** O `fundo` de cada tema (src/index.css), para a barra do navegador. */
const FUNDO = { claro: '#f2efe8', escuro: '#16130f' }

const ouvintes = new Set<() => void>()
/** O tema da tela aberta, quando ela só tem um (decisão 0069). */
let daTela: 'escuro' | null = null
/** O que vale quando o navegador recusa o localStorage: só até recarregar. */
let naMemoria: EscolhaDeTema = 'aparelho'

export function temaEscolhido(): EscolhaDeTema {
  try {
    const guardado = localStorage.getItem(CHAVE_DO_TEMA)
    return guardado === 'claro' || guardado === 'escuro' ? guardado : naMemoria
  } catch {
    return naMemoria
  }
}

function aplicar() {
  const escolha = temaEscolhido()
  const doAparelho = window.matchMedia?.(CLARO).matches ? 'claro' : 'escuro'
  const tema = daTela ?? (escolha === 'aparelho' ? doAparelho : escolha)
  document.documentElement.dataset.tema = tema
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', FUNDO[tema])
}

export function escolherTema(escolha: EscolhaDeTema) {
  naMemoria = escolha
  try {
    if (escolha === 'aparelho') localStorage.removeItem(CHAVE_DO_TEMA)
    else localStorage.setItem(CHAVE_DO_TEMA, escolha)
  } catch {
    // Sem onde guardar, vale até recarregar.
  }
  aplicar()
  ouvintes.forEach((avisar) => avisar())
}

/** A tela só existe no tema escuro; devolve como soltar. */
export function prenderNoEscuro(): () => void {
  daTela = 'escuro'
  aplicar()
  return () => {
    daTela = null
    aplicar()
  }
}

/** Aplica o tema e acompanha o aparelho e as outras abas do app. */
export function acompanharTema() {
  aplicar()
  window.matchMedia?.(CLARO).addEventListener('change', aplicar)
  window.addEventListener('storage', (evento) => {
    if (evento.key !== null && evento.key !== CHAVE_DO_TEMA) return
    naMemoria = 'aparelho'
    aplicar()
    ouvintes.forEach((avisar) => avisar())
  })
}

export function useTemaEscolhido(): EscolhaDeTema {
  return useSyncExternalStore((avisar) => {
    ouvintes.add(avisar)
    return () => ouvintes.delete(avisar)
  }, temaEscolhido)
}
