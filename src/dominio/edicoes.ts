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
export function contarFaixas(edicao: EdicaoComTitulo): number | null {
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

/** Uma opção do seletor: uma edição e as equivalentes que ela representa. */
export interface OpcaoDeEdicao extends EdicaoDoAlbum {
  /** O da edição ou, sem ele, o de uma equivalente. */
  link: string | null
  /** Os ids de todas as edições da opção, inclusive a dela. */
  equivalentes: string[]
}

/** O formato do primeiro disco, sem as variações ("12\" Vinyl", "SHM-CD"). */
export function formatoDa(edicao: EdicaoComTitulo): string | null {
  const formato = edicao.media?.[0]?.format
  if (!formato) return null
  if (/vinyl/i.test(formato)) return 'vinil'
  if (/cassette/i.test(formato)) return 'cassete'
  if (/digital media/i.test(formato)) return 'digital'
  if (/sacd/i.test(formato)) return 'SACD'
  // "VCD" e "SVCD" são vídeo.
  if (/(?<!V)CD/.test(formato)) return 'CD'
  return formato
}

const MAXIMO_NO_SELETOR = 30

/**
 * Junta as edições que seriam a mesma escolha (decisão 0024): o mesmo disco,
 * por formato e número de faixas; as com marca, também por ano. Cada link do
 * Spotify tem a sua opção, e as edições sem link ficam com a do primeiro.
 */
function juntarEquivalentes(
  emOrdem: readonly EdicaoDoAlbum[],
  representante: (grupo: readonly EdicaoDoAlbum[]) => EdicaoDoAlbum,
): OpcaoDeEdicao[] {
  const grupos = new Map<string, EdicaoDoAlbum[]>()
  for (const item of emOrdem) {
    const chave = [
      item.marca ?? '',
      item.marca ? (anoDe(item.edicao.date) ?? '') : '',
      formatoDa(item.edicao) ?? '',
      contarFaixas(item.edicao) ?? '',
    ].join('|')
    const grupo = grupos.get(chave)
    if (grupo) grupo.push(item)
    else grupos.set(chave, [item])
  }

  return [...grupos.values()].flatMap((grupo) => {
    const links = new Set(grupo.flatMap((e) => e.link ?? []))
    const [primeiro = null, ...outros] = links
    return [primeiro, ...outros].map((link) => {
      const daOpcao = grupo.filter((e) => (e.link ?? primeiro) === link)
      return {
        ...representante(daOpcao),
        link,
        equivalentes: daOpcao.map((e) => e.edicao.id),
      }
    })
  })
}

/**
 * A edição original e as opções do seletor, a partir de todas as edições do
 * álbum. Entram as Official (ou todas, se não houver nenhuma), em ordem de
 * data; no empate, a que tem link do Spotify e depois a ordem do MusicBrainz.
 * A original é a sem marca de reedição que tem a data do álbum; sem ela, a
 * primeira sem marca, ou a primeira de todas.
 */
export function edicoesDoAlbum(
  edicoes: readonly EdicaoMB[],
  /** A data do primeiro lançamento do álbum, parcial ou completa. */
  dataDoAlbum: string | null | undefined,
  /** O id da edição que o usuário escolheu: fica sempre no seletor. */
  preferida?: string | null,
  /** A original que uma correção aceita apontou (decisão 0063). */
  corrigida?: string | null,
): {
  original: OpcaoDeEdicao | null
  /** A original primeiro; depois, em ordem de data. */
  seletor: OpcaoDeEdicao[]
  /**
   * Para o passo 3 do link do botão: a mais antiga com link que seja o mesmo
   * disco; sem nenhuma, a mais antiga com link.
   */
  maisAntigaComLink: EdicaoDoAlbum | null
  /** Todas as consideradas, em ordem de data. */
  emOrdem: EdicaoDoAlbum[]
} {
  const oficiais = edicoes.filter((e) => e.status === 'Official')
  const consideradas = oficiais.length > 0 ? oficiais : edicoes

  const anoDoAlbum = anoDe(dataDoAlbum)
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

  // A da comunidade vem antes; uma edição que saiu do MusicBrainz não conta.
  // Uma data incompleta ("1969") conta como 1º de janeiro e passaria na
  // frente do lançamento de verdade: a data do álbum vem antes da ordem.
  const semMarca = emOrdem.filter((e) => e.marca === null)
  const escolhida =
    (corrigida && emOrdem.find((e) => e.edicao.id === corrigida)) ||
    (semMarca.find((e) => dataDoAlbum && e.edicao.date === dataDoAlbum) ??
      semMarca[0] ??
      emOrdem[0])

  const opcoes = juntarEquivalentes(
    emOrdem,
    (grupo) =>
      grupo.find((e) => e === escolhida) ??
      grupo.find((e) => e.edicao.id === preferida) ??
      grupo.find((e) => e.link !== null) ??
      grupo[0],
  )
  const temEdicao = (opcao: OpcaoDeEdicao, id: string | null | undefined) =>
    id != null && opcao.equivalentes.includes(id)
  const original =
    opcoes.find((o) => temEdicao(o, escolhida?.edicao.id)) ?? null

  // Quem fica quando não cabem todas; dentro de cada peso, a mais antiga.
  const peso = (opcao: OpcaoDeEdicao) => {
    if (opcao === original) return 0
    if (temEdicao(opcao, preferida)) return 1
    if (opcao.link) return 2
    return opcao.marca === null ? 3 : 4
  }
  const porData = (a: OpcaoDeEdicao, b: OpcaoDeEdicao) =>
    compararDatas(a.edicao.date, b.edicao.date)
  const seletor = opcoes
    .sort((a, b) => peso(a) - peso(b) || porData(a, b))
    .filter((o, posicao) => posicao < MAXIMO_NO_SELETOR || peso(o) <= 2)
    .sort(
      (a, b) =>
        Number(b === original) - Number(a === original) || porData(a, b),
    )

  const comLink = emOrdem.filter((e) => e.link !== null)
  return {
    original,
    seletor,
    maisAntigaComLink:
      comLink.find((e) => e.marca === null) ?? comLink[0] ?? null,
    emOrdem,
  }
}

/**
 * O nome da opção no seletor: "Original", "Original (digital, 2016)",
 * "Edição especial (CD, 2017), 23 faixas". O número de faixas aparece quando
 * não é o da original.
 */
export function nomeDaEdicao(
  opcao: OpcaoDeEdicao,
  original: OpcaoDeEdicao | null,
): string {
  if (opcao.edicao.id === original?.edicao.id) return opcao.marca ?? 'Original'
  const detalhes = [formatoDa(opcao.edicao), anoDe(opcao.edicao.date)]
    .filter((detalhe) => detalhe !== null)
    .join(', ')
  const faixas = contarFaixas(opcao.edicao)
  return [
    opcao.marca ?? 'Original',
    detalhes && ` (${detalhes})`,
    faixas !== null &&
      original !== null &&
      faixas !== contarFaixas(original.edicao) &&
      `, ${faixas} ${faixas === 1 ? 'faixa' : 'faixas'}`,
  ]
    .filter(Boolean)
    .join('')
}

const NOMES_DOS_GRUPOS: Record<MarcaDeReedicao | 'sem-marca', string> = {
  'sem-marca': 'Originais',
  Remaster: 'Remasters',
  Reedição: 'Reedições',
  'Edição especial': 'Edições especiais',
}

/** As opções por tipo de edição; o grupo da original vem primeiro. */
export function gruposDoSeletor(
  seletor: readonly OpcaoDeEdicao[],
): { nome: string; opcoes: OpcaoDeEdicao[] }[] {
  const grupos = new Map<string, OpcaoDeEdicao[]>()
  for (const opcao of seletor) {
    const nome = NOMES_DOS_GRUPOS[opcao.marca ?? 'sem-marca']
    const grupo = grupos.get(nome)
    if (grupo) grupo.push(opcao)
    else grupos.set(nome, [opcao])
  }
  return [...grupos].map(([nome, opcoes]) => ({ nome, opcoes }))
}

/** A opção que a edição `id` ocupa no seletor; sem ela, a original. */
export function edicaoExibida(
  album: Pick<ReturnType<typeof edicoesDoAlbum>, 'original' | 'seletor'>,
  id: string | null | undefined,
): OpcaoDeEdicao | null {
  return (
    album.seletor.find((o) => id != null && o.equivalentes.includes(id)) ??
    album.original
  )
}
