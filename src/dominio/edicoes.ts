// Edições de um álbum (fase-1.md, Regras de domínio).
// `marcaDeReedicao` partiu do `reissueTag` do protótipo. A data sozinha não
// basta: o mesmo disco relançado em digital não é reedição (decisão 0020).

import type { EdicaoMB, MidiaMB } from '../api/musicbrainz'
import { anoDe, compararDatas } from './datas'
import { linkDaEdicao } from './spotify'

export type MarcaDeReedicao = 'Remaster' | 'Edição especial' | 'Reedição'

/** O que a regra lê de uma edição; o `EdicaoMB` serve. */
export interface EdicaoComTitulo {
  title: string
  disambiguation?: string | null
  date?: string | null
  media?: MidiaMB[]
}

// O hífen pode ser o comum ou o tipográfico: "re‐mastered".
const REMASTER = /re[-\u2010\u2011]?master/
/** Só numa edição posterior: no lançamento, "mix" pode ser o próprio título. */
const NOVA_MIXAGEM = /\bmix\b/
const EDICAO_ESPECIAL =
  /deluxe|expanded|special|collector|anniversary|edition|edição|oknotok|bonus/

/**
 * Quantas faixas a edição tem, em todos os discos. As camadas SACD de um SACD
 * híbrido repetem a camada CD e não contam. Sem a informação, null.
 */
function contarFaixas(edicao: EdicaoComTitulo): number | null {
  const total = (edicao.media ?? [])
    .filter((m) => !m.format?.startsWith('Hybrid SACD (SACD layer'))
    .reduce((soma, m) => soma + m['track-count'], 0)
  return total || null
}

/** Mais de um ano depois do álbum; sem uma das datas, não dá para dizer. */
function ePosterior(edicao: EdicaoComTitulo, anoDoAlbum: number | null) {
  const ano = anoDe(edicao.date)
  return Boolean(ano && anoDoAlbum && ano > anoDoAlbum + 1)
}

function marcaNoTexto(edicao: EdicaoComTitulo): MarcaDeReedicao | null {
  const texto = textoDa(edicao)
  if (REMASTER.test(texto)) return 'Remaster'
  if (EDICAO_ESPECIAL.test(texto)) return 'Edição especial'
  return null
}

const textoDa = (edicao: EdicaoComTitulo) =>
  `${edicao.title} ${edicao.disambiguation ?? ''}`.toLowerCase()

/**
 * Os números de faixas do disco como foi lançado: os das edições com data de
 * até um ano depois do álbum e sem marca no texto. Pode haver mais de um: o
 * Surfer Rosa saiu em 1988 com 13 faixas no vinil e 14 no CD.
 */
export function faixasDoLancamento(
  edicoes: readonly EdicaoComTitulo[],
  anoDoAlbum: number | null,
): ReadonlySet<number> {
  const doLancamento = edicoes.filter(
    (e) => anoDe(e.date) && !ePosterior(e, anoDoAlbum) && !marcaNoTexto(e),
  )
  return new Set(
    doLancamento.map(contarFaixas).filter((faixas) => faixas !== null),
  )
}

/**
 * Marca pelo título e pela desambiguação. Sem marca no texto, uma edição
 * lançada mais de um ano depois do álbum é o mesmo disco se tiver o número de
 * faixas do lançamento; com faixas a mais ou a menos, ou sem essa informação,
 * é Reedição.
 */
export function marcaDeReedicao(
  edicao: EdicaoComTitulo,
  anoDoAlbum: number | null,
  faixas: ReadonlySet<number> = new Set(),
): MarcaDeReedicao | null {
  const noTexto = marcaNoTexto(edicao)
  if (noTexto || !ePosterior(edicao, anoDoAlbum)) return noTexto
  if (NOVA_MIXAGEM.test(textoDa(edicao))) return 'Edição especial'
  const quantas = contarFaixas(edicao)
  return quantas !== null && faixas.has(quantas) ? null : 'Reedição'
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
  /**
   * Para o passo 3 do link do botão: a mais antiga com link que seja o mesmo
   * disco; sem nenhuma, a mais antiga com link. Pode estar fora do seletor.
   */
  maisAntigaComLink: EdicaoDoAlbum | null
} {
  const oficiais = edicoes.filter((e) => e.status === 'Official')
  const consideradas = oficiais.length > 0 ? oficiais : edicoes

  const faixas = faixasDoLancamento(consideradas, anoDoAlbum)

  // O sort do JavaScript é estável: no empate total, fica a ordem do MusicBrainz.
  const emOrdem = consideradas
    .map((edicao): EdicaoDoAlbum => ({
      edicao,
      marca: marcaDeReedicao(edicao, anoDoAlbum, faixas),
      link: linkDaEdicao(edicao),
    }))
    .sort(
      (a, b) =>
        compararDatas(a.edicao.date, b.edicao.date) ||
        Number(b.link !== null) - Number(a.link !== null),
    )

  const original = emOrdem.find((e) => e.marca === null) ?? emOrdem[0] ?? null

  const comLink = emOrdem.filter((e) => e.link !== null)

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
    maisAntigaComLink:
      comLink.find((e) => e.marca === null) ?? comLink[0] ?? null,
  }
}
