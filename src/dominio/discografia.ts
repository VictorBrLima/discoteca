// A discografia do artista (fase-1.md, Regras de domínio; decisão 0017):
// release groups do MusicBrainz em ordem de lançamento original, com o tipo
// de cada um. O release group já junta as edições de um álbum, então
// remasters e reedições ficam dentro do disco original (história 24).

import { anoDe, ordenarPorData } from './datas'
import {
  tipoDeLancamento,
  type GrupoComTipos,
  type TipoDeLancamento,
} from './tipos'

/** O que a regra lê de um release group da discografia. */
export interface GrupoDaDiscografia extends GrupoComTipos {
  id: string
  title: string
  'first-release-date'?: string | null
  disambiguation?: string | null
}

export interface DiscoDoArtista {
  id: string
  titulo: string
  /** Como o MusicBrainz escreve, parcial ou completa; sem data, null. */
  data: string | null
  ano: number | null
  tipo: TipoDeLancamento
  desambiguacao?: string
}

/** O filtro padrão: só os discos originais, os álbuns de estúdio (história 22). */
export const TIPOS_PADRAO: ReadonlySet<TipoDeLancamento> = new Set(['estudio'])

/**
 * Os discos em ordem de lançamento original; sem data no fim, empate pelo
 * título. Um release group repetido (páginas que se sobrepõem) entra uma vez.
 */
export function discosDaDiscografia(
  grupos: readonly GrupoDaDiscografia[],
): DiscoDoArtista[] {
  const porId = new Map<string, DiscoDoArtista>()
  for (const grupo of grupos) {
    if (porId.has(grupo.id)) continue
    const data = grupo['first-release-date'] || null
    porId.set(grupo.id, {
      id: grupo.id,
      titulo: grupo.title,
      data,
      ano: anoDe(data),
      tipo: tipoDeLancamento(grupo),
      ...(grupo.disambiguation ? { desambiguacao: grupo.disambiguation } : {}),
    })
  }
  return ordenarPorData([...porId.values()])
}

/** Quantos discos há de cada tipo; os tipos sem disco ficam de fora. */
export function contarPorTipo(
  discos: readonly DiscoDoArtista[],
): Map<TipoDeLancamento, number> {
  const contagem = new Map<TipoDeLancamento, number>()
  for (const { tipo } of discos)
    contagem.set(tipo, (contagem.get(tipo) ?? 0) + 1)
  return contagem
}

/** Os discos dos tipos marcados, na mesma ordem; os tipos se somam. */
export function filtrarPorTipos(
  discos: readonly DiscoDoArtista[],
  tipos: ReadonlySet<TipoDeLancamento>,
): DiscoDoArtista[] {
  return discos.filter((disco) => tipos.has(disco.tipo))
}
