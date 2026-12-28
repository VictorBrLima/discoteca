// As jornadas do Início: as de artista e as criadas pela pessoa (decisão 0089)
// juntas, a mexida por último primeiro.

import type { JornadaLida } from '../dados/consultasDaJornada'
import type { JornadaPropriaLida } from '../dados/consultasDasJornadasProprias'
import type { EstadoNaJornada } from '../dominio/jornada'
import { creditoDaJornada } from '../dominio/jornadasProprias'
import { lancamentoDe } from '../dominio/registro'
import { enderecoDaAba } from './artista/abas'
import { nomeDoModo, textoDoProgresso } from './artista/textosDaJornada'

export interface JornadaEmAndamento {
  /** O endereço da jornada; também a distingue das outras. */
  para: string
  nome: string
  proximo: { id: string; titulo: string; data?: string | null }
  posicao: number
  total: number
  criadaPorVoce: boolean
  /** De quem é a que começou por um link (decisão 0107). */
  autor?: string
}

export interface JornadaCompleta {
  para: string
  nome: string
  estados: EstadoNaJornada[]
  /** "Essencial · 7 de 9 ouvidos". */
  detalhe: string
}

const maisNovas = <T extends { mexidaEm: string }>(itens: T[]) =>
  itens.sort((a, b) => b.mexidaEm.localeCompare(a.mexidaEm))

export function jornadasDoInicio(
  deArtista: readonly JornadaLida[],
  proprias: readonly JornadaPropriaLida[],
): { emAndamento: JornadaEmAndamento[]; completas: JornadaCompleta[] } {
  const emAndamento: (JornadaEmAndamento & { mexidaEm: string })[] = []
  const completas: (JornadaCompleta & { mexidaEm: string })[] = []
  for (const j of deArtista) {
    const { nome, mexidaEm, proximo, posicao, total, estados } = j
    if (proximo && posicao !== null)
      emAndamento.push({
        para: `/artista/${j.artistaId}`,
        nome,
        proximo,
        posicao,
        total,
        criadaPorVoce: false,
        mexidaEm,
      })
    else
      completas.push({
        para: enderecoDaAba(j.artistaId, 'jornada'),
        nome,
        estados,
        detalhe: `${nomeDoModo(j.modo)} · ${textoDoProgresso(j)}`,
        mexidaEm,
      })
  }
  for (const { jornada, progresso, mexidaEm } of proprias) {
    const { proximo, posicao, total, ouvidos, estados } = progresso
    const para = `/jornadas/${jornada.id}`
    const { nome } = jornada
    if (proximo && posicao !== null)
      emAndamento.push({
        para,
        nome,
        proximo: {
          id: proximo.albumId,
          titulo: proximo.titulo,
          data: lancamentoDe(proximo),
        },
        posicao,
        total,
        criadaPorVoce: !jornada.de,
        autor: jornada.de?.autor,
        mexidaEm,
      })
    else
      completas.push({
        para,
        nome,
        estados,
        detalhe: `${creditoDaJornada(jornada)} · ${ouvidos} de ${total} ouvidos`,
        mexidaEm,
      })
  }
  return {
    emAndamento: maisNovas(emAndamento),
    completas: maisNovas(completas),
  }
}
