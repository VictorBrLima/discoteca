// Sua nota que salva no toque, com aviso e Desfazer (decisão 0019). O painel
// da Discografia e a página do Álbum usam a mesma regra: os toques seguidos
// formam uma série, e o Desfazer volta a nota de antes dela.

import { useRef, useState } from 'react'
import type { Nota } from '../dados/banco'
import type { Desfazer } from '../dados/registro'
import { textoDaNota } from '../dominio/registro'
import { useAvisar } from './avisos'

export interface EntradaDaNota {
  albumId: string
  titulo: string
  nota: Nota | undefined
  /** Grava Sua nota; undefined tira a nota. */
  aoSalvar: (nota: Nota | undefined) => Promise<Desfazer>
}

export function useNotaNoToque({
  albumId,
  titulo,
  nota,
  aoSalvar,
}: EntradaDaNota) {
  const avisar = useAvisar()
  // O valor muda no toque, antes de o banco responder.
  const [valor, setValor] = useState(nota)
  const [gravando, setGravando] = useState(0)
  const [lida, setLida] = useState(nota)
  // Os desfazeres das gravações da série, na ordem.
  const desfazeres = useRef<Desfazer[]>([])
  const original = useRef(nota)

  // A nota mudou por fora (uma escuta salva, outra aba): segue o banco, menos
  // no meio de uma gravação, em que o banco ainda conta o passo anterior.
  if (lida !== nota) {
    setLida(nota)
    if (gravando === 0) setValor(nota)
  }

  /** Começa outra série: o Desfazer passa a voltar a nota de agora. */
  function recomecar() {
    setValor(nota)
    desfazeres.current = []
    original.current = nota
  }

  /** Desfaz do último passo ao primeiro: cada um volta só o que mudou. */
  async function desfazerTudo(daVez: Desfazer[], antes: Nota | undefined) {
    for (const desfazer of daVez.toReversed()) await desfazer()
    daVez.length = 0
    setValor(antes)
  }

  async function mudar(nova: Nota | undefined) {
    const daVez = desfazeres.current
    const antes = original.current
    setValor(nova)
    setGravando((n) => n + 1)
    try {
      daVez.push(await aoSalvar(nova))
      avisar({
        texto:
          nova === undefined
            ? `Nota tirada de ${titulo}.`
            : `Sua nota de ${titulo}: ${textoDaNota(nova)}.`,
        desfazer: () => desfazerTudo(daVez, antes),
        muda: [`nota:${albumId}`],
      })
    } catch {
      setValor(nota)
      avisar({ texto: 'Não deu para salvar a nota. Tente de novo.' })
    } finally {
      setGravando((n) => n - 1)
    }
  }

  return { valor, mudar, recomecar }
}
