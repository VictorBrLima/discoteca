import type { JornadaLida } from '../../dados/consultasDaJornada'
import type { Modo } from '../../dominio/tipos'

export const MODOS: ReadonlyArray<{
  modo: Modo
  nome: string
  descricao: string
}> = [
  {
    modo: 'essencial',
    nome: 'Essencial',
    descricao: 'Só os álbuns de estúdio',
  },
  {
    modo: 'completo',
    nome: 'Completo',
    descricao: 'Álbuns de estúdio, EPs e discos ao vivo',
  },
  {
    modo: 'arqueologo',
    nome: 'Arqueólogo',
    descricao: 'Tudo: também singles, coletâneas, remixes e demos',
  },
]

export const nomeDoModo = (modo: Modo) =>
  MODOS.find((m) => m.modo === modo)?.nome ?? modo

export const contarDiscos = (n: number) => (n === 1 ? '1 disco' : `${n} discos`)
export const contarOuvidos = (n: number) =>
  n === 1 ? '1 ouvido' : `${n} ouvidos`

/** "Disco 3 de 9", o lugar do disco da vez. */
export const textoDaPosicao = (j: JornadaLida) =>
  `Disco ${j.posicao} de ${j.total}`

/**
 * "Disco 3 de 9 · 2 ouvidos"; sem próximo, "7 de 9 ouvidos". Na coluna
 * estreita, a linha quebra no ponto, nunca entre o número e "ouvidos".
 */
export function textoDoProgresso(j: JornadaLida): string {
  return j.posicao === null
    ? `${j.ouvidos} de ${j.total} ouvidos`
    : `${textoDaPosicao(j)} · ${contarOuvidos(j.ouvidos).replace(' ', '\u00a0')}`
}

/**
 * O lugar de um disco na jornada, para a página dele: "Disco 3 de 9 · 2
 * ouvidos"; fora do modo, "2 de 9 ouvidos".
 */
export function textoDoLugar(j: JornadaLida, albumId: string): string {
  const lugar = j.contados.findIndex((d) => d.id === albumId)
  return textoDoProgresso({ ...j, posicao: lugar < 0 ? null : lugar + 1 })
}

/** O nome dos sulcos para leitores de tela (DESIGN.md, Sulcos da jornada). */
export function rotuloDosSulcos(j: JornadaLida): string {
  return j.posicao === null
    ? `Jornada: ${j.ouvidos} de ${j.total} discos ouvidos`
    : `Jornada: disco ${j.posicao} de ${j.total}, ${contarOuvidos(j.ouvidos)}`
}

/** O fim da jornada: tudo ouvido, ou só abandonados pela frente. */
export function textoDoFim(j: JornadaLida): string {
  const modo = `do modo ${nomeDoModo(j.modo)}`
  if (j.abandonados === 0)
    return j.total === 1
      ? `Você ouviu o único disco ${modo}.`
      : `Você ouviu os ${j.total} discos ${modo}.`
  const estao = j.abandonados === 1 ? '1 está' : `${j.abandonados} estão`
  return `Você ouviu ${j.ouvidos} de ${contarDiscos(j.total)} ${modo}, e ${estao} como Abandonado.`
}
