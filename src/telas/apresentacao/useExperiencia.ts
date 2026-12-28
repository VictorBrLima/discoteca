import { useCallback, useState } from 'react'
import type { Nota } from '../../dados/banco'
import { RESENHA_DE_EXEMPLO } from './exemplos'
import { entre } from './rolagem'

const NOTA_DE_EXEMPLO = 4

export interface Experiencia {
  /** A nota à vista: a da pessoa ou, se ela só passou, a de exemplo. */
  nota: Nota | undefined
  notaPropria: boolean
  resenha: string
  resenhaPropria: boolean
  darNota: (nota: Nota | undefined) => void
  /** null devolve a resenha de exemplo. */
  escrever: (resenha: string | null) => void
  /** Preenche o exemplo conforme a cena passa; voltar a rolagem o desfaz. */
  passarOExemplo: (progresso: number) => void
}

/**
 * A nota e a resenha que a pessoa experimenta na página. Nada é guardado, e o
 * que ela fez nunca é trocado pelo exemplo.
 */
export function useExperiencia(): Experiencia {
  const [nota, setNota] = useState<Nota | undefined>()
  const [resenha, setResenha] = useState<string | null>(null)
  const [notaDeExemplo, setNotaDeExemplo] = useState(0)
  const [letras, setLetras] = useState(0)

  const passarOExemplo = useCallback((progresso: number) => {
    setNotaDeExemplo(
      Math.round(entre(progresso, 0.59, 0.655) * NOTA_DE_EXEMPLO * 2) / 2,
    )
    setLetras(
      Math.round(entre(progresso, 0.86, 0.97) * RESENHA_DE_EXEMPLO.length),
    )
  }, [])

  return {
    nota: nota ?? (notaDeExemplo || undefined),
    notaPropria: nota !== undefined,
    resenha: resenha ?? RESENHA_DE_EXEMPLO.slice(0, letras),
    resenhaPropria: resenha !== null,
    darNota: setNota,
    escrever: setResenha,
    passarOExemplo,
  }
}
