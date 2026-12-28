// O banco do navegador pode não responder (decisão 0109): outra aba da
// Discoteca, que o celular parou em segundo plano, segura os dados, ou o
// navegador não o abriu. O Dexie não avisa, e a tela esperaria calada.

import Dexie, { RangeSet } from 'dexie'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { BancoDoUsuario } from './banco'
import { useBanco } from './contextoBanco'

/** Depois disto sem resposta, a tela diz o que houve. */
export const ESPERA_DO_BANCO_MS = 3000

/** Uma leitura que só termina com todas as tabelas livres. */
const ler = (banco: BancoDoUsuario) =>
  banco.transaction('r', banco.tables, () => banco.configuracoes.count())

/**
 * Refaz as leituras ao vivo, como o próprio Dexie quando a página volta do
 * histórico: a que o banco derrubou não se repete sozinha.
 */
const lerDeNovo = () =>
  Dexie.on.storagemutated.fire({ all: new RangeSet(-Infinity, [[]]) })

/** Sem isto, o Dexie não abre de novo um banco que falhou ao abrir. */
const soltar = (banco: Dexie) => banco.close({ disableAutoOpen: false })

const escondido = () => document.visibilityState === 'hidden'

/**
 * Confere o banco ao abrir o app, a cada tela e ao voltar a ele, e tenta de
 * novo quando ele falha. Diz se ele está parado.
 */
export function useBancoParado(tela: string): boolean {
  const banco = useBanco()
  const [parado, setParado] = useState(false)
  const montado = useRef(false)
  const conferindo = useRef(false)
  const falhou = useRef(false)
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined)

  const conferir = useEffectEvent(async () => {
    clearTimeout(relogio.current)
    relogio.current = setTimeout(() => {
      // Em segundo plano o relógio corre, e o banco talvez não.
      if (!escondido()) setParado(true)
    }, ESPERA_DO_BANCO_MS)
    // A leitura que ainda espera responde por esta também.
    if (conferindo.current) return
    conferindo.current = true
    let respondeu = true
    try {
      await ler(banco)
    } catch {
      if (!montado.current) return
      falhou.current = true
      try {
        soltar(banco)
        await ler(banco)
      } catch {
        respondeu = false
      }
    } finally {
      conferindo.current = false
    }
    clearTimeout(relogio.current)
    if (!montado.current) return
    setParado(!respondeu)
    // Também quando ele só volta numa conferência depois da que falhou.
    if (respondeu && falhou.current) {
      falhou.current = false
      lerDeNovo()
    }
  })

  useEffect(() => {
    montado.current = true
    const aoVoltar = () => {
      if (!escondido()) void conferir()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      montado.current = false
      clearTimeout(relogio.current)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [])
  useEffect(() => void conferir(), [tela])

  return parado
}

/** O bastante para a última gravação subir à conta. */
export const ESPERA_PARA_SOLTAR_MS = 5000

/**
 * O celular para as abas em segundo plano sem fechar os bancos delas, e a que
 * está aberta espera para sempre. Escondida, a aba os solta antes, e de novo a
 * cada 5 segundos: o que outra aba grava a faz ler, e a leitura os abre.
 */
export function soltarBancosEmSegundoPlano(): () => void {
  let relogio: ReturnType<typeof setInterval> | undefined
  let soltou = false
  const soltarTodos = () => {
    soltou = true
    // Fora dos tipos do Dexie; fechar tira o banco da própria lista.
    const { connections } = Dexie as unknown as { connections: Dexie[] }
    for (const banco of [...connections]) soltar(banco)
  }
  const aoMudar = () => {
    clearInterval(relogio)
    if (escondido()) {
      relogio = setInterval(soltarTodos, ESPERA_PARA_SOLTAR_MS)
    } else if (soltou) {
      soltou = false
      lerDeNovo()
    }
  }
  document.addEventListener('visibilitychange', aoMudar)
  document.addEventListener('freeze', soltarTodos)
  return () => {
    clearInterval(relogio)
    document.removeEventListener('visibilitychange', aoMudar)
    document.removeEventListener('freeze', soltarTodos)
  }
}
