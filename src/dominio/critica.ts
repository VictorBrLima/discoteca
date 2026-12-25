// Nota da crítica (fase-1.md, Regras de domínio). `notaDe0a100` é o
// `normScore` do protótipo, com o sinal de menos Unicode trocado por "-" e
// sem deixar passar resultado inválido (fora de 0 a 100 ou NaN). `estrelas`
// substitui o `starsHTML`: devolve dados, e a tela desenha.

import type { RelacaoMB } from '../api/musicbrainz'
import { compararNomes, normalizar } from './texto.ts'

export type Estrela = 'cheia' | 'meia' | 'vazia'

export interface NotaDaCritica {
  /** Quem deu a nota, como veio do Wikidata. */
  fonte: string
  /** No formato original: "4.5/5", "92%", "A−"; vazia, só há o link. */
  nota: string
  /** Onde ler: do Wikidata, do MusicBrainz ou da comunidade (0063 e 0064). */
  url?: string
}

const LETRAS: Record<string, number> = {
  'A+': 98,
  A: 95,
  'A-': 91,
  'B+': 87,
  B: 83,
  'B-': 80,
  'C+': 77,
  C: 73,
  'C-': 70,
  'D+': 67,
  D: 63,
  'D-': 60,
  E: 50,
  F: 40,
}

const FRACAO = /^([\d.]+)\s*\/\s*([\d.]+)$/
const PORCENTAGEM = /^([\d.]+)\s*%$/

function converter(texto: string): number | null {
  const limpo = texto.trim().replace(',', '.').replace('−', '-')
  const fracao = FRACAO.exec(limpo)
  if (fracao) {
    const divisor = Number(fracao[2])
    return divisor > 0 ? (Number(fracao[1]) / divisor) * 100 : null
  }
  const porcentagem = PORCENTAGEM.exec(limpo)
  if (porcentagem) return Number(porcentagem[1])
  return LETRAS[limpo.toUpperCase()] ?? null
}

/** A nota convertida para 0 a 100, ou null se não converte. */
export function notaDe0a100(texto: string): number | null {
  const valor = converter(texto)
  if (valor === null || !Number.isFinite(valor)) return null
  const arredondado = Math.round(valor)
  return arredondado >= 0 && arredondado <= 100 ? arredondado : null
}

/**
 * A média da crítica em meias estrelas (0 a 5): a média das notas
 * convertidas, arredondada à dezena e dividida por 20. Cada nota volta com
 * o valor convertido, ou null para aparecer no formato original.
 */
export function criticaEmEstrelas(notas: readonly NotaDaCritica[]): {
  estrelas: number | null
  notas: Array<NotaDaCritica & { valor: number | null }>
} {
  const comValor = notas.map((n) => ({ ...n, valor: notaDe0a100(n.nota) }))
  const valores = comValor.flatMap((n) => (n.valor === null ? [] : [n.valor]))
  if (valores.length === 0) return { estrelas: null, notas: comValor }
  const media = valores.reduce((soma, v) => soma + v, 0) / valores.length
  return { estrelas: (Math.round(media / 10) * 10) / 20, notas: comValor }
}

/** Uma linha do Wikidata sobre o disco: nota, prêmio, indicação ou página. */
export interface AvaliacaoDoDisco {
  tipo: 'nota' | 'premio' | 'indicacao' | 'pagina'
  /** O item da fonte ou do prêmio (QID); null na nota sem fonte. */
  id: string | null
  nome: string | null
  /** Só nas notas, como veio. */
  nota?: string
  /** Onde ler a crítica: nas notas, se houver, e nas páginas. */
  url?: string
  ano: number | null
}

export interface CriticaDoDisco {
  /** 0 a 5 em meias estrelas; null sem nenhuma nota que converta. */
  media: number | null
  quantasNaMedia: number
  /** Cada fonte com a nota na escala dela: "4,5/5", "94/100". */
  fontes: NotaDaCritica[]
  premios: Array<{ nome: string; ano: number | null; ganhou: boolean }>
}

/**
 * A escala de cada fonte que o Wikidata costuma trazer sem ela (decisão
 * 0027): "5" do AllMusic é 5/5, "94" do Album of the Year é 94/100. A nota
 * sem escala de outra fonte aparece, mas não entra na média.
 */
const ESCALAS: Readonly<Record<string, number>> = {
  Q31181: 5, // AllMusic
  Q48989591: 100, // Album of the Year
  Q150248: 100, // Metacritic
  Q4778122: 10, // AnyDecentMusic?
  Q721140: 10, // Pitchfork
  Q33511: 5, // Rolling Stone
  Q1388362: 5, // Sputnikmusic
}

function comEscala(nota: string, fonte: string | null): string {
  const escala = fonte && Object.hasOwn(ESCALAS, fonte) && ESCALAS[fonte]
  return escala && /^\d+([.,]\d+)?$/.test(nota.trim())
    ? `${nota.trim()}/${escala}`
    : nota
}

/**
 * Com duas páginas do mesmo site: a que tem mais partes no endereço é a do
 * formato novo do Metacritic ("music/disco/artista"), e a do antigo já não
 * abre; entre iguais, a mais curta, porque a reedição leva o nome dela junto.
 */
function melhorPagina(nova: string, atual: string): boolean {
  const partes = (url: string) => url.split('/').length
  return (
    partes(nova) > partes(atual) ||
    (partes(nova) === partes(atual) && nova.length < atual.length)
  )
}

const SEM_NOME = 'Fonte não informada'

/** O que a aba Crítica mostra, a partir das linhas do Wikidata. */
export function criticaDoDisco(
  linhas: readonly AvaliacaoDoDisco[],
): CriticaDoDisco {
  const porFonte = new Map<string, NotaDaCritica>()
  for (const { tipo, id, nome, nota, url } of linhas) {
    if (tipo !== 'nota' || nota === undefined) continue
    const fonte = nome ?? SEM_NOME
    // Pelo item: duas fontes sem rótulo não são a mesma.
    const chave = id ?? fonte
    const atual = porFonte.get(chave)
    const nova = { fonte, nota: comEscala(nota, id), ...(url ? { url } : {}) }
    // Repetida, a fonte conta uma vez: fica a primeira que converte.
    if (!atual || (notaDe0a100(atual.nota) === null && notaDe0a100(nova.nota)))
      porFonte.set(chave, nova)
  }
  // A página de cada fonte leva a nota até onde ler, e vale mais que a
  // referência dela, que pode ser outra página; sem a nota, fica só para ler.
  const paginas = new Map<string, { fonte: string; url: string }>()
  for (const { tipo, id, nome, url } of linhas) {
    if (tipo !== 'pagina' || !id || !url) continue
    const atual = paginas.get(id)
    if (!atual || melhorPagina(url, atual.url))
      paginas.set(id, { fonte: nome ?? nomeDoSite(url), url })
  }
  for (const [id, { fonte, url }] of paginas) {
    const atual = porFonte.get(id)
    porFonte.set(id, {
      fonte: atual && atual.fonte !== SEM_NOME ? atual.fonte : fonte,
      nota: atual?.nota ?? '',
      url,
    })
  }
  const { estrelas: media, notas } = criticaEmEstrelas([...porFonte.values()])

  const ganhos = new Set(
    linhas.filter((l) => l.tipo === 'premio').map((l) => l.id),
  )
  const premios = new Map<string, CriticaDoDisco['premios'][number]>()
  for (const { tipo, id, nome, ano } of linhas) {
    if (tipo === 'nota' || tipo === 'pagina' || !id || !nome) continue
    const ganhou = tipo === 'premio'
    if (!ganhou && ganhos.has(id)) continue
    if (!premios.has(id)) premios.set(id, { nome, ano, ganhou })
  }
  return {
    media,
    quantasNaMedia: notas.filter((n) => n.valor !== null).length,
    fontes: notas.map(({ fonte, nota, url }) => ({
      fonte,
      nota: nota.replaceAll('.', ','),
      ...(url ? { url } : {}),
    })),
    premios: [...premios.values()].sort(
      (a, b) =>
        Number(b.ganhou) - Number(a.ganhou) ||
        (a.ano ?? Infinity) - (b.ano ?? Infinity) ||
        compararNomes(a.nome, b.nome),
    ),
  }
}

/** O endereço, se for da web: ele vira link na tela. */
export function enderecoWeb(texto: string | undefined): string | null {
  try {
    const url = new URL(texto ?? '')
    return /^https?:$/.test(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

/** Os sites que o MusicBrainz liga como resenha, pelo nome da publicação. */
const SITES: Readonly<Record<string, string>> = {
  'allmusic.com': 'AllMusic',
  'albumoftheyear.org': 'Album of the Year',
  'articles.chicagotribune.com': 'Chicago Tribune',
  'avclub.com': 'The A.V. Club',
  'bbc.co.uk': 'BBC',
  'chicagotribune.com': 'Chicago Tribune',
  'content.time.com': 'Time',
  'drownedinsound.com': 'Drowned in Sound',
  'entertainment.time.com': 'Time',
  'ew.com': 'Entertainment Weekly',
  'folha.uol.com.br': 'Folha de S.Paulo',
  'g1.globo.com': 'G1',
  'guardian.co.uk': 'The Guardian',
  'metacritic.com': 'Metacritic',
  'nme.com': 'NME',
  'nytimes.com': 'The New York Times',
  'pastemagazine.com': 'Paste',
  'pitchfork.com': 'Pitchfork',
  'pitchforkmedia.com': 'Pitchfork',
  'popmatters.com': 'PopMatters',
  'robertchristgau.com': 'Robert Christgau',
  'rollingstone.com': 'Rolling Stone',
  'rollingstone.com.br': 'Rolling Stone Brasil',
  'rollingstone.uol.com.br': 'Rolling Stone Brasil',
  'slantmagazine.com': 'Slant',
  'sputnikmusic.com': 'Sputnikmusic',
  'theguardian.com': 'The Guardian',
  'thequietus.com': 'The Quietus',
}

/** O nome da publicação ou, sem ele, o endereço do site. */
function nomeDoSite(endereco: string): string {
  const site = endereco
    // Uma cópia do Internet Archive leva o endereço da página no caminho.
    .replace(/^https?:\/\/web\.archive\.org\/web\/[^/]+\//, '')
    .replace(/^https?:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/^www\d?\./, '')
  return Object.hasOwn(SITES, site) ? SITES[site] : site
}

/**
 * As resenhas que o MusicBrainz liga ao álbum, junto das fontes: uma já na
 * lista só ganha o link que faltava, e as outras entram sem nota.
 */
export function comResenhas(
  critica: CriticaDoDisco,
  links: readonly RelacaoMB[] = [],
): CriticaDoDisco {
  const fontes = [...critica.fontes]
  for (const { type, url: recurso, ended } of links) {
    if (ended || (type !== 'review' && type !== 'allmusic')) continue
    const url = enderecoWeb(recurso?.resource)
    if (!url) continue
    const fonte = nomeDoSite(url)
    const i = fontes.findIndex((f) => normalizar(f.fonte) === normalizar(fonte))
    if (i < 0) fontes.push({ fonte, nota: '', url })
    else fontes[i] = { ...fontes[i], url: fontes[i].url ?? url }
  }
  return { ...critica, fontes }
}

/** Cinco estrelas para um valor de 0 a 5 em meias estrelas. */
export function estrelas(valor: number): Estrela[] {
  return [1, 2, 3, 4, 5].map((i) =>
    valor >= i ? 'cheia' : valor >= i - 0.5 ? 'meia' : 'vazia',
  )
}
