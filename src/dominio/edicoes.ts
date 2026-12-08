// Edições de um álbum (fase-1.md, Regras de domínio).
// `marcaDeReedicao` é o `reissueTag` do protótipo, migrado sem mudança: a
// marca por data erra a edição digital posterior, e a correção é a #2.

import type { EdicaoMB } from '../api/musicbrainz'
import { compararDatas } from './datas'
import { linkDaEdicao } from './spotify'

export type MarcaDeReedicao = 'Remaster' | 'Edição especial' | 'Reedição'

/** O que a regra lê de uma edição; o `EdicaoMB` serve. */
export interface EdicaoComTitulo {
  title: string
  disambiguation?: string | null
  date?: string | null
}

const REMASTER = /remaster/
const EDICAO_ESPECIAL =
  /deluxe|expanded|special|collector|anniversary|edition|edição|oknotok|bonus/

const anoDe = (data?: string | null) => (data ? Number(data.slice(0, 4)) : null)

/**
 * Marca pelo título e pela desambiguação; sem marca no texto, uma edição
 * lançada mais de um ano depois do álbum é Reedição.
 */
export function marcaDeReedicao(
  edicao: EdicaoComTitulo,
  anoDoAlbum: number | null,
): MarcaDeReedicao | null {
  const texto = `${edicao.title} ${edicao.disambiguation ?? ''}`.toLowerCase()
  if (REMASTER.test(texto)) return 'Remaster'
  if (EDICAO_ESPECIAL.test(texto)) return 'Edição especial'
  const ano = anoDe(edicao.date)
  if (ano && anoDoAlbum && ano > anoDoAlbum + 1) return 'Reedição'
  return null
}

export interface EdicaoDoAlbum {
  edicao: EdicaoMB
  marca: MarcaDeReedicao | null
  link: string | null
}

const MAXIMO_NO_SELETOR = 30

/**
 * A edição original e as edições do seletor, a partir de todas as edições
 * do álbum. Entram as Official (ou todas, se não houver nenhuma), em ordem
 * de data; no empate, a que tem link do Spotify e depois a ordem do
 * MusicBrainz. A original é a primeira sem marca de reedição, ou a primeira.
 */
export function edicoesDoAlbum(
  edicoes: readonly EdicaoMB[],
  anoDoAlbum: number | null,
): {
  original: EdicaoDoAlbum | null
  seletor: EdicaoDoAlbum[]
  /** Para o passo 3 do link do botão; pode estar fora das 30 do seletor. */
  maisAntigaComLink: EdicaoDoAlbum | null
} {
  const oficiais = edicoes.filter((e) => e.status === 'Official')
  const consideradas = oficiais.length > 0 ? oficiais : edicoes

  // O sort do JavaScript é estável: no empate total, fica a ordem do MusicBrainz.
  const emOrdem = consideradas
    .map((edicao): EdicaoDoAlbum => ({
      edicao,
      marca: marcaDeReedicao(edicao, anoDoAlbum),
      link: linkDaEdicao(edicao),
    }))
    .sort(
      (a, b) =>
        compararDatas(a.edicao.date, b.edicao.date) ||
        Number(b.link !== null) - Number(a.link !== null),
    )

  const original = emOrdem.find((e) => e.marca === null) ?? emOrdem[0] ?? null

  const vistas = new Set<string>()
  const seletor = emOrdem.filter(({ edicao, link }) => {
    const chave = [
      edicao.title,
      edicao.disambiguation ?? '',
      edicao.date?.slice(0, 4) ?? '',
      link ?? '',
    ].join('|')
    if (vistas.has(chave)) return false
    vistas.add(chave)
    return true
  })

  return {
    original,
    seletor: seletor.slice(0, MAXIMO_NO_SELETOR),
    maisAntigaComLink: emOrdem.find((e) => e.link !== null) ?? null,
  }
}
