// Onde está o rosto em cada foto de artista (decisão 0081). A tabela sai de
// scripts/enquadrar-fotos.py e só é baixada quando a primeira foto aparece.

import { useEffect, useState } from 'react'

/** O quadrado a mostrar, em milésimos da largura da foto. */
export interface Corte {
  esquerda: number
  topo: number
  lado: number
  /** A altura da foto inteira: guarda o lugar dela antes de chegar. */
  altura: number
}

/** [esquerda, topo, lado, altura], ou 0 na foto em que não se achou rosto. */
type Tabela = Record<string, number[] | 0>

let tabela: Tabela | undefined
let carregando: Promise<void> | undefined

/** Baixa a tabela uma vez; se falhar, a próxima foto tenta de novo. */
export function carregarEnquadramentos(): Promise<void> {
  carregando ??= import('../dados/enquadramentos.json').then(
    (modulo) => {
      tabela = modulo.default as Tabela
    },
    () => {
      carregando = undefined
    },
  )
  return carregando
}

/** FNV-1a de 32 bits em hexadecimal; a mesma conta do script. */
export function chaveDaFoto(arquivo: string): string {
  let resumo = 0x811c9dc5
  for (const byte of new TextEncoder().encode(arquivo))
    resumo = Math.imul(resumo ^ byte, 0x01000193)
  return (resumo >>> 0).toString(16).padStart(8, '0')
}

/**
 * O corte da foto; null quando ela não está na tabela ou não tem rosto, e
 * undefined enquanto a tabela não chega.
 */
export function useCorte(foto: string): Corte | null | undefined {
  const [pronta, setPronta] = useState(tabela !== undefined)
  useEffect(() => {
    if (pronta) return
    let desmontou = false
    void carregarEnquadramentos().then(() => {
      if (!desmontou) setPronta(true)
    })
    return () => {
      desmontou = true
    }
  }, [pronta])

  if (!pronta) return undefined
  const valores = tabela?.[chaveDaFoto(foto)]
  if (!valores) return null
  const [esquerda, topo, lado, altura] = valores
  return { esquerda, topo, lado, altura }
}
