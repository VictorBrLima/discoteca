// As correções da comunidade (docs/correcoes.md, decisão 0063): o que dá para
// corrigir na Discoteca e o efeito de cada correção aceita sobre os dados que
// vêm das fontes. O MusicBrainz continua a fonte do resto: nome, data, faixas,
// créditos e capa se corrigem lá, e valem para o mundo todo.

import { formatarData } from './datas'
import {
  criticaEmEstrelas,
  notaDe0a100,
  type CriticaDoDisco,
  type NotaDaCritica,
} from './critica'
import { normalizarLinkSpotify } from './spotify'
import { normalizar } from './texto'
import type { Trilha } from './trilhas'

/** O valor de cada campo; o servidor confere o mesmo formato. */
export type Correcao =
  | { campo: 'genero'; valor: { nome: string } }
  | { campo: 'tags'; valor: { nomes: string[] } }
  | {
      campo: 'spotify'
      valor: { edicaoId: string; edicao: string; url: string }
    }
  | { campo: 'edicao'; valor: { edicaoId: string; edicao: string } }
  | { campo: 'critica'; valor: { fonte: string; url: string; nota?: string } }
  | { campo: 'trilha'; valor: { trilhaId: string; trilha: string } }
  | CorrecaoDoArtista

/** O que se completa na página do artista (decisão 0083). */
export type CorrecaoDoArtista =
  | { campo: 'artista_foto'; valor: ValorDaFoto }
  | { campo: 'artista_bio'; valor: { texto: string } }
  | { campo: 'artista_inicio'; valor: { data: string } }
  | { campo: 'artista_origem'; valor: { nome: string } }
  | { campo: 'artista_genero'; valor: { nome: string } }
  /** Só de um disco da loja: a data dos outros se corrige na fonte. */
  | { campo: 'disco_data'; valor: { data: string } }

export interface ValorDaFoto {
  /** Quem enviou a tirou, ou ela tem licença livre. */
  origem: 'propria' | 'livre'
  /** Quem fotografou. */
  credito: string
  /** A página que diz a licença. */
  url?: string
}

export type CampoDaCorrecao = Correcao['campo']

export const NOMES_DOS_CAMPOS: Record<CampoDaCorrecao, string> = {
  genero: 'Gênero',
  tags: 'Tags',
  spotify: 'Link do Spotify',
  edicao: 'Edição original',
  critica: 'Crítica com link',
  trilha: 'Disco fora de lugar numa trilha',
  artista_foto: 'Foto',
  artista_bio: 'Biografia',
  artista_inicio: 'Nascimento ou formação',
  artista_origem: 'Origem',
  artista_genero: 'Gênero principal',
  disco_data: 'Data original',
}

/** Uma correção aceita, que vale para todos. */
export type CorrecaoAceita = Correcao & {
  id: string
  /** O que ela corrige: o disco ou, num campo `artista_*`, o artista. */
  albumId: string
  /** Ausente sem conta, ou quando a pessoa apagou a dela. */
  arroba?: string
}

export const MAXIMO_DE_TAGS = 8

/** "rock, art rock ,Rock" vira ["rock", "art rock"]. */
export function tagsDoTexto(texto: string): string[] {
  const vistas = new Set<string>()
  return texto
    .split(',')
    .map((t) => t.trim().replace(/\s+/g, ' '))
    .filter((t) => {
      const chave = normalizar(t)
      if (!chave || vistas.has(chave)) return false
      vistas.add(chave)
      return true
    })
}

/** Só https, sem usuário no meio: o link vai para a tela de outras pessoas. */
export function enderecoDaProva(texto: string): string | null {
  const limpo = texto.trim()
  if (limpo.length > 500 || !/^https:\/\/[^\s<>"]+$/i.test(limpo)) return null
  try {
    const url = new URL(limpo)
    return url.protocol === 'https:' &&
      !url.username &&
      /\.[a-z]{2,}$/i.test(url.hostname) &&
      url.href.length <= 500
      ? url.href
      : null
  } catch {
    return null
  }
}

/** "a correção em Clube da Esquina" ou "a foto de Alberto Salgado". */
export function nomeDaCorrecao(
  correcao: Pick<Correcao, 'campo'> & { retrato: { titulo: string } },
): string {
  const { campo, retrato } = correcao
  switch (campo) {
    case 'artista_foto':
      return `a foto de ${retrato.titulo}`
    case 'artista_bio':
      return `a biografia de ${retrato.titulo}`
    case 'artista_inicio':
      return `a data de ${retrato.titulo}`
    case 'artista_origem':
      return `a origem de ${retrato.titulo}`
    case 'artista_genero':
      return `o gênero de ${retrato.titulo}`
    case 'disco_data':
      return `a data de ${retrato.titulo}`
    default:
      return `a correção em ${retrato.titulo}`
  }
}

/** O valor em uma linha, para a fila e a lista de quem sugeriu. */
export function textoDoValor(correcao: Correcao): string {
  switch (correcao.campo) {
    case 'genero':
      return correcao.valor.nome
    case 'tags':
      return correcao.valor.nomes.join(', ')
    case 'spotify':
      return `${correcao.valor.edicao}: ${correcao.valor.url}`
    case 'edicao':
      return correcao.valor.edicao
    case 'critica':
      // A nota só aparece a pedido: quem confere pode não ter ouvido o disco.
      return correcao.valor.fonte
    case 'trilha':
      return `Tirar da trilha ${correcao.valor.trilha}`
    case 'artista_foto':
      return correcao.valor.origem === 'propria'
        ? `Foto de ${correcao.valor.credito}, que declarou ter tirado e deixou usar`
        : `Foto de ${correcao.valor.credito}, com licença livre`
    case 'artista_bio':
      return correcao.valor.texto
    case 'artista_inicio':
    case 'disco_data':
      return formatarData(correcao.valor.data)
    case 'artista_origem':
    case 'artista_genero':
      return correcao.valor.nome
  }
}

/**
 * O que a página do disco diz de uma correção aceita. A nota da crítica fica
 * de fora: ela só aparece na aba Crítica, depois da escuta.
 */
export function textoNoDisco(correcao: Correcao): string {
  switch (correcao.campo) {
    case 'spotify':
      return `Link do Spotify (${correcao.valor.edicao})`
    case 'edicao':
      return `Edição original (${correcao.valor.edicao})`
    case 'critica':
      return `Crítica de ${correcao.valor.fonte}`
    case 'trilha':
      return `Fora da trilha ${correcao.valor.trilha}`
    default:
      return NOMES_DOS_CAMPOS[correcao.campo]
  }
}

/** O que as correções dizem de um disco, por campo. */
export interface CorrecoesDoDisco {
  todas: readonly CorrecaoAceita[]
  genero?: string
  tags: readonly string[]
  /** Uma por edição, com o link já conferido. */
  links: readonly { edicaoId: string; url: string }[]
  /** O id da edição que a comunidade diz ser a original. */
  original?: string
  criticas: readonly { fonte: string; url: string; nota?: string }[]
  /** A data original de um disco da loja. */
  data?: string
}

export const SEM_CORRECOES: CorrecoesDoDisco = {
  todas: [],
  tags: [],
  links: [],
  criticas: [],
}

export function correcoesDoDisco(
  aceitas: readonly CorrecaoAceita[],
): CorrecoesDoDisco {
  if (aceitas.length === 0) return SEM_CORRECOES
  const links: { edicaoId: string; url: string }[] = []
  const criticas: { fonte: string; url: string; nota?: string }[] = []
  let genero: string | undefined
  let tags: readonly string[] = []
  let original: string | undefined
  let data: string | undefined
  for (const c of aceitas) {
    if (c.campo === 'genero') genero = c.valor.nome
    else if (c.campo === 'tags') tags = c.valor.nomes
    else if (c.campo === 'edicao') original = c.valor.edicaoId
    else if (c.campo === 'disco_data') data = c.valor.data
    else if (c.campo === 'spotify') {
      const url = normalizarLinkSpotify(c.valor.url)
      if (url) links.push({ edicaoId: c.valor.edicaoId, url })
    } else if (c.campo === 'critica') {
      const url = enderecoDaProva(c.valor.url)
      if (url) criticas.push({ ...c.valor, url })
    }
  }
  return { todas: aceitas, genero, tags, links, original, criticas, data }
}

/**
 * As críticas da comunidade junto das do Wikidata. A mesma fonte conta uma vez,
 * e vale a da comunidade, que tem o link; sem nota nela, fica a do Wikidata.
 */
export function comCriticasDaComunidade(
  critica: CriticaDoDisco,
  criticas: CorrecoesDoDisco['criticas'],
): CriticaDoDisco {
  if (criticas.length === 0) return critica
  const fontes: NotaDaCritica[] = [...critica.fontes]
  for (const { fonte, url, nota: escrita } of criticas) {
    // Sem escala, ela não entraria na média e tiraria a do Wikidata.
    const nota = escrita && notaDe0a100(escrita) !== null ? escrita : undefined
    const i = fontes.findIndex((f) => normalizar(f.fonte) === normalizar(fonte))
    if (i < 0) fontes.push({ fonte, url, nota: nota ?? '' })
    else fontes[i] = { ...fontes[i], url, nota: nota ?? fontes[i].nota }
  }
  const { estrelas: media, notas } = criticaEmEstrelas(fontes)
  return {
    ...critica,
    media,
    quantasNaMedia: notas.filter((n) => n.valor !== null).length,
    fontes,
  }
}

/** A trilha sem os discos que uma correção tirou; a mesma, se nenhum saiu. */
export function trilhaCorrigida(
  trilha: Trilha,
  foraDaTrilha: ReadonlyMap<string, ReadonlySet<string>>,
): Trilha {
  const fora = foraDaTrilha.get(trilha.id)
  if (!fora || !trilha.discos.some((d) => fora.has(d.albumId))) return trilha
  return {
    ...trilha,
    discos: trilha.discos.filter((d) => !fora.has(d.albumId)),
  }
}

/** Os discos que as correções tiraram de cada trilha. */
export function foraDasTrilhas(
  aceitas: readonly CorrecaoAceita[],
): ReadonlyMap<string, ReadonlySet<string>> {
  const fora = new Map<string, Set<string>>()
  for (const c of aceitas) {
    if (c.campo !== 'trilha') continue
    const daTrilha = fora.get(c.valor.trilhaId)
    if (daTrilha) daTrilha.add(c.albumId)
    else fora.set(c.valor.trilhaId, new Set([c.albumId]))
  }
  return fora
}

/** Onde corrigir no MusicBrainz o que não se corrige aqui. */
export function paginasDoMusicBrainz(
  albumId: string,
  edicaoId?: string,
): { nome: string; url: string }[] {
  const site = 'https://musicbrainz.org'
  return [
    {
      nome: 'Nome do disco',
      url: `${site}/release-group/${albumId}/edit`,
    },
    ...(edicaoId
      ? [
          { nome: 'Data e faixas', url: `${site}/release/${edicaoId}/edit` },
          {
            nome: 'Créditos',
            url: `${site}/release/${edicaoId}/edit-relationships`,
          },
          { nome: 'Capa', url: `${site}/release/${edicaoId}/cover-art` },
        ]
      : [
          {
            nome: 'Data, faixas, créditos e capa',
            url: `${site}/release-group/${albumId}`,
          },
        ]),
  ]
}
