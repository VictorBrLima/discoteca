import type { PointerEvent } from 'react'
import { IconeAlca } from '../../componentes/icones'
import { MenuDeAcoes } from '../../componentes/MenuDeAcoes'

/** A alça de uma linha: arrasta ou, com um toque, abre as mesmas mudanças. */
export function MudarDeLugar({
  titulo,
  lugar,
  quantos,
  aoPegar,
  arrastou,
  mover,
}: {
  titulo: string
  /** A partir de 0. */
  lugar: number
  quantos: number
  aoPegar: (evento: PointerEvent<HTMLButtonElement>) => void
  arrastou: () => boolean
  mover: (para: number) => void
}) {
  const ultimo = quantos - 1
  const acoes = [
    { nome: 'Subir', para: lugar - 1, cabe: lugar > 0 },
    { nome: 'Descer', para: lugar + 1, cabe: lugar < ultimo },
    { nome: 'Levar ao começo', para: 0, cabe: lugar > 1 },
    { nome: 'Levar ao fim', para: ultimo, cabe: lugar < ultimo - 1 },
  ]
  return (
    <MenuDeAcoes
      titulo={titulo}
      acoes={acoes
        .filter((a) => a.cabe)
        .map(({ nome, para }) => ({ nome, escolher: () => mover(para) }))}
      alca={{
        nome: `Mudar ${titulo} de lugar`,
        dica: 'Arraste para mudar de lugar',
        icone: <IconeAlca />,
        aoPegar,
        arrastou,
      }}
    />
  )
}
