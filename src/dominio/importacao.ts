// Trazer as notas de outros sites (entrega 7, decisão 0066): o que há no
// arquivo do Rate Your Music ou do Last.fm e qual disco do MusicBrainz é cada
// linha. Funções puras; quem pergunta ao MusicBrainz é src/dados/trazerNotas.

import type { AlbumDoIndice } from '../api/indice'
import type { AlbumDaBuscaMB } from '../api/musicbrainz'
import type { Nota, RetratoDeAlbum } from '../dados/banco'
import { CsvCortado, lerCsv } from './csv'
import { anoDe } from './datas'
import { tituloSemRemaster } from './favoritas'
import { notaValida, retratoDoDisco } from './registro'
import { normalizar } from './texto'
import { tipoDeLancamento } from './tipos'

export type Origem = 'rym' | 'lastfm'

/** Um disco do arquivo, ainda sem saber qual é no MusicBrainz. */
export interface DiscoDoArquivo {
  titulo: string
  /** O nome do artista e, se houver, o mesmo nome em outra escrita. */
  artistas: string[]
  ano: number | null
  nota?: Nota
  resenha?: string
  /** Sem nota nem resenha, na lista de desejos do Rate Your Music. */
  desejo?: true
  /** Quantas vezes a pessoa ouviu faixas do disco, no Last.fm. */
  reproducoes?: number
}

export interface ArquivoLido {
  origem: Origem
  discos: DiscoDoArquivo[]
  /** Os que o arquivo tem e não entram: sem nota, ou com poucas faixas. */
  ignorados: number
}

/** O arquivo não é o que se espera; a mensagem vai para a tela. */
export class ArquivoRecusado extends Error {}

/** No Last.fm, um disco com menos faixas diferentes que isto não conta. */
export const FAIXAS_PARA_CONTAR = 5
/** No Last.fm, os mais ouvidos; o resto da cauda não vale a espera. */
export const LIMITE_DO_LASTFM = 500

const ENTIDADES: Record<string, string> = {
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  nbsp: ' ',
  aelig: 'æ',
  oelig: 'œ',
  oslash: 'ø',
  szlig: 'ß',
}

/** "&eacute;" é a letra e o acento, que o Unicode junta. */
const ACENTOS: Record<string, string> = {
  grave: '\u0300',
  acute: '\u0301',
  circ: '\u0302',
  tilde: '\u0303',
  uml: '\u0308',
  ring: '\u030a',
  cedil: '\u0327',
}

function deNome(nome: string): string | undefined {
  const acentuada = /^([a-z])([a-z]+)$/i.exec(nome)
  const acento = acentuada && ACENTOS[acentuada[2].toLowerCase()]
  if (acento) return (acentuada[1] + acento).normalize('NFC')
  const simples = ENTIDADES[nome.toLowerCase()]
  // "&Oslash;" é a maiúscula de "&oslash;".
  return /^[A-Z]/.test(nome) ? simples?.toUpperCase() : simples
}

const deCodigo = (codigo: number, senao: string) =>
  codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : senao

/** "&amp;" vira "&"; "\u{30cf}", o jeito do Rate Your Music, vira "ハ". */
export function desfazerEscapes(texto: string): string {
  return texto
    .replace(/\\u\{([0-9a-f]{1,6})\}/gi, (tudo, hex: string) =>
      deCodigo(parseInt(hex, 16), tudo),
    )
    .replace(
      /&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]+));/gi,
      (tudo, dec?: string, hex?: string, nome?: string) => {
        if (dec) return deCodigo(Number(dec), tudo)
        if (hex) return deCodigo(parseInt(hex, 16), tudo)
        return deNome(nome!) ?? tudo
      },
    )
}

/** O nome da coluna sem espaços, sublinhados nem maiúsculas. */
const chaveDaColuna = (nome: string) =>
  nome.toLowerCase().replace(/[\s_\uFEFF]+/g, '')

const semRepetir = (nomes: readonly string[]) => [
  ...new Set(nomes.map((n) => n.trim()).filter(Boolean)),
]

/** Marcas da edição no fim do título, entre parênteses ou depois de " - ". */
const PALAVRAS_DE_EDICAO =
  /\b(deluxe|expanded|edition|edição|remaster(ed|izad[oa])?|anniversary|bonus|explicit|reissue|collector'?s|special)\b/i

/** O título sem a edição: "Blue (Deluxe Edition)" é o disco "Blue". */
export function tituloSemEdicao(titulo: string): string {
  let limpo = tituloSemRemaster(titulo).trim()
  for (;;) {
    const fim =
      /^(.+?)\s*[([]([^()[\]]*)[)\]]$/.exec(limpo) ??
      /^(.+)\s[-–—]\s([^-–—]*)$/.exec(limpo)
    if (!fim || !PALAVRAS_DE_EDICAO.test(fim[2])) return limpo
    limpo = fim[1].trim()
  }
}

/** O nome comparável; um só de símbolos ("÷") fica como foi escrito. */
const chaveDoTitulo = (titulo: string) =>
  normalizar(titulo) || titulo.toLowerCase().replace(/\s+/g, '')

/**
 * Os títulos que valem como o do disco: o escrito, sem a edição e, no Rate
 * Your Music, sem o nome alternativo entre colchetes ("Weezer [Blue Album]").
 */
function titulosDe(titulo: string): string[] {
  const semEdicao = tituloSemEdicao(titulo)
  const alternativo = /^(.+?)\s*\[(.+)\]$/.exec(semEdicao)
  return semRepetir([titulo, semEdicao, ...(alternativo?.slice(1, 3) ?? [])])
}

/** O título para perguntar ao MusicBrainz: sem edição nem nome alternativo. */
export const tituloParaBuscar = (titulo: string): string =>
  tituloSemEdicao(titulo).replace(/^(.+?)\s*\[.+\]$/, '$1')

/** As palavras que cada site escreve de um jeito: "The", "&", "and", "e"… */
const LIGACOES = new Set(['the', 'and', 'e', 'y', 'et', 'und', 'with'])

function chaveDoArtista(nome: string): string {
  const palavras = normalizar(nome)
    .split(' ')
    .filter((p) => !LIGACOES.has(p))
  return palavras.join(' ') || chaveDoTitulo(nome)
}

function lerRym(
  colunas: Map<string, number>,
  linhas: readonly string[][],
): ArquivoLido {
  const discos: DiscoDoArquivo[] = []
  let ignorados = 0
  for (const linha of linhas) {
    const campo = (nome: string) =>
      desfazerEscapes(linha[colunas.get(nome) ?? -1] ?? '').trim()
    const titulo = campo('title')
    const nome = `${campo('firstname')} ${campo('lastname')}`.trim()
    const localizado =
      `${campo('firstnamelocalized')} ${campo('lastnamelocalized')}`.trim()
    // "ハチ [Hachi]": os dois nomes no mesmo campo.
    const juntos = /^(.+?) \[(.+)\]$/.exec(nome)
    const artistas = semRepetir([
      ...(juntos ? [juntos[1], juntos[2]] : [nome]),
      localizado,
    ])
    if (!titulo || artistas.length === 0) {
      ignorados++
      continue
    }
    // De 1 a 10, em pontos inteiros; 0 é sem nota.
    const nota = Number(campo('rating')) / 2
    // Aspas soltas podem partir a resenha, a última coluna, em várias.
    const daResenha = colunas.get('review') ?? -1
    const resenha =
      daResenha === colunas.size - 1
        ? desfazerEscapes(linha.slice(daResenha).join(',')).trim()
        : campo('review')
    const disco: DiscoDoArquivo = {
      titulo,
      artistas,
      ano: anoDe(/^\d{4}/.exec(campo('releasedate'))?.[0]),
      ...(notaValida(nota) && { nota }),
      ...(resenha && { resenha }),
    }
    if (disco.nota === undefined && !disco.resenha) {
      if (campo('ownership').toLowerCase() !== 'w') {
        ignorados++
        continue
      }
      disco.desejo = true
    }
    discos.push(disco)
  }
  return { origem: 'rym', discos, ignorados }
}

function lerLastfm(
  { artista, album, faixa }: Record<'artista' | 'album' | 'faixa', number>,
  linhas: readonly string[][],
): ArquivoLido {
  const grupos = new Map<
    string,
    { titulo: string; artista: string; faixas: Set<string>; vezes: number }
  >()
  for (const linha of linhas) {
    const nome = desfazerEscapes(linha[artista] ?? '').trim()
    const titulo = tituloSemEdicao(desfazerEscapes(linha[album] ?? '').trim())
    if (!nome || !titulo) continue
    const chave = `${chaveDoArtista(nome)}|${chaveDoTitulo(titulo)}`
    let grupo = grupos.get(chave)
    if (!grupo) {
      grupo = { titulo, artista: nome, faixas: new Set(), vezes: 0 }
      grupos.set(chave, grupo)
    }
    grupo.vezes++
    grupo.faixas.add(chaveDoTitulo(tituloSemRemaster(linha[faixa] ?? '')))
  }
  const discos = [...grupos.values()]
    .filter((g) => g.faixas.size >= FAIXAS_PARA_CONTAR)
    .sort((a, b) => b.vezes - a.vezes)
    .slice(0, LIMITE_DO_LASTFM)
    .map((g) => ({
      titulo: g.titulo,
      artistas: [g.artista],
      ano: null,
      reproducoes: g.vezes,
    }))
  return { origem: 'lastfm', discos, ignorados: grupos.size - discos.length }
}

/** "09 Jun 2008, 17:16" ou "09 Jun 2008 17:16", do lastfm-to-csv. */
const DATA_DO_LASTFM = /^\d{1,2} [A-Za-z]{3} \d{4},? \d{1,2}:\d{2}$/

/**
 * Os discos do arquivo. O site se reconhece pelas colunas, e não pelo nome do
 * arquivo: a ordem delas pode mudar. Lança `ArquivoRecusado`.
 */
export function lerArquivo(texto: string): ArquivoLido {
  let linhas: string[][]
  try {
    linhas = lerCsv(texto)
  } catch (falha) {
    if (falha instanceof CsvCortado)
      throw new ArquivoRecusado(
        'O arquivo parece cortado no meio. Exporte de novo e tente outra vez.',
        { cause: falha },
      )
    throw falha
  }
  if (linhas.length === 0) throw new ArquivoRecusado('O arquivo está vazio.')

  const colunas = new Map(linhas[0].map((nome, i) => [chaveDaColuna(nome), i]))
  const resto = linhas.slice(1)
  const tem = (...nomes: string[]) => nomes.every((n) => colunas.has(n))
  let lido: ArquivoLido
  if (tem('rymalbum', 'lastname', 'title', 'rating'))
    lido = lerRym(colunas, resto)
  else if (tem('artist', 'album', 'track'))
    lido = lerLastfm(
      {
        artista: colunas.get('artist')!,
        album: colunas.get('album')!,
        faixa: colunas.get('track')!,
      },
      resto,
    )
  // O lastfm-to-csv não escreve os nomes das colunas. A primeira linha pode ser
  // a faixa que tocava na hora, ainda sem data.
  else if (
    linhas
      .slice(0, 2)
      .some((l) => l.length === 4 && DATA_DO_LASTFM.test(l[3].trim()))
  )
    lido = lerLastfm({ artista: 0, album: 1, faixa: 2 }, linhas)
  else
    throw new ArquivoRecusado(
      'Este arquivo não é do Rate Your Music nem do Last.fm. Escolha o CSV que o site exporta.',
    )

  if (lido.discos.length === 0)
    throw new ArquivoRecusado(
      lido.origem === 'rym'
        ? 'O arquivo não tem nenhum disco com nota, resenha ou na lista de desejos.'
        : `O arquivo não tem nenhum disco com ${FAIXAS_PARA_CONTAR} faixas diferentes ouvidas.`,
    )
  return lido
}

/** O texto do arquivo: UTF-8 ou, se não for, o do Windows. */
export function textoDoArquivo(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** Um disco do MusicBrainz que pode ser o do arquivo. */
export interface Candidato {
  retrato: RetratoDeAlbum
  /** Entre dois com o mesmo nome, ganha o de menor ordem: o de estúdio é 0. */
  ordem: number
  /** Os nomes que valem como o do artista: o crédito e cada um dele. */
  artistas: string[]
}

/** Estúdio, outro álbum (trilha, ao vivo, coletânea), EP e o resto. */
function ordemDoTipo(grupo: AlbumDaBuscaMB): number {
  if (tipoDeLancamento(grupo) === 'estudio') return 0
  if (grupo['primary-type'] === 'Album') return 1
  return grupo['primary-type'] === 'EP' ? 2 : 3
}

export function candidatoDaBusca(grupo: AlbumDaBuscaMB): Candidato | null {
  const creditos = grupo['artist-credit']
  if (!creditos?.length) return null
  const credito = creditos.map((c) => c.name + (c.joinphrase ?? '')).join('')
  return {
    retrato: retratoDoDisco(
      {
        id: grupo.id,
        titulo: grupo.title,
        data: grupo['first-release-date'],
      },
      credito,
      creditos[0].artist.id,
    ),
    ordem: ordemDoTipo(grupo),
    artistas: semRepetir([
      credito,
      ...creditos.flatMap((c) => [c.name, c.artist.name]),
    ]),
  }
}

export const candidatoDoIndice = (album: AlbumDoIndice): Candidato => ({
  retrato: retratoDoDisco(
    {
      id: album.mbid,
      titulo: album.nome,
      data: album.ano === null ? null : String(album.ano),
    },
    album.artista,
    album.artistaMbid,
  ),
  ordem: 0,
  artistas: [album.artista],
})

/** Os discos do índice pelo título comparável, para achar sem varrer. */
export function porTitulo(
  albuns: readonly AlbumDoIndice[],
): Map<string, Candidato[]> {
  const mapa = new Map<string, Candidato[]>()
  for (const album of albuns) {
    const chave = chaveDoTitulo(album.nome)
    mapa.set(chave, [...(mapa.get(chave) ?? []), candidatoDoIndice(album)])
  }
  return mapa
}

export interface Achado {
  retrato: RetratoDeAlbum
  /** false: o nome bate, mas o ano não, ou há mais de um. A pessoa confere. */
  certo: boolean
}

/** O arquivo e o MusicBrainz às vezes datam o mesmo disco com um ano de diferença. */
export const TOLERANCIA_EM_ANOS = 1

const maisAntigoPrimeiro = (a: Candidato, b: Candidato) =>
  (a.retrato.data ?? '9999').localeCompare(b.retrato.data ?? '9999')

/**
 * Qual dos candidatos é o disco. Só valem os que têm o mesmo título (sem a
 * edição) e o mesmo artista; entre os do mesmo ano (com um de tolerância),
 * ganha o álbum de estúdio e, depois, o ano mais perto. Sem um vencedor claro,
 * o mais provável vem com `certo: false`.
 */
export function escolher(
  disco: DiscoDoArquivo,
  candidatos: readonly Candidato[],
): Achado | null {
  const artistas = new Set(disco.artistas.map(chaveDoArtista))
  const doArtista = candidatos.filter((c) =>
    c.artistas.some((nome) => artistas.has(chaveDoArtista(nome))),
  )
  const comTitulo = (titulo: string) => {
    const chave = chaveDoTitulo(titulo)
    return doArtista.filter((c) => chaveDoTitulo(c.retrato.titulo) === chave)
  }
  const iguais =
    titulosDe(disco.titulo)
      .map(comTitulo)
      .find((lista) => lista.length > 0) ?? []
  if (iguais.length === 0) return null

  const doMelhorTipo = (lista: Candidato[]) => {
    const menor = Math.min(...lista.map((c) => c.ordem))
    return lista.filter((c) => c.ordem === menor)
  }
  const { ano } = disco
  if (ano === null) {
    const [primeiro, ...outros] = doMelhorTipo(iguais).sort(maisAntigoPrimeiro)
    return { retrato: primeiro.retrato, certo: outros.length === 0 }
  }

  const distancia = (c: Candidato) =>
    c.retrato.ano === null ? Infinity : Math.abs(c.retrato.ano - ano)
  const menor = Math.min(...iguais.map(distancia))
  const finalistas = doMelhorTipo(
    iguais.filter((c) => distancia(c) <= Math.max(menor, TOLERANCIA_EM_ANOS)),
  )
  const menorDosFinalistas = Math.min(...finalistas.map(distancia))
  const [primeiro, ...outros] = finalistas
    .filter((c) => distancia(c) === menorDosFinalistas)
    .sort(maisAntigoPrimeiro)
  return {
    retrato: primeiro.retrato,
    // Um single do ano exato pode ser o que a pessoa avaliou, e não o álbum.
    certo:
      menor <= TOLERANCIA_EM_ANOS &&
      menorDosFinalistas === menor &&
      outros.length === 0,
  }
}

/**
 * O disco no índice, sem ir à rede; null se não estiver lá ou se houver
 * dúvida. O ano tem de ser o mesmo: o índice só tem os mais ouvidos, e o de um
 * ano antes pode ser outro disco. Sem o ano, um disco com o nome do artista não sai daqui: há bandas
 * com vários assim.
 */
export function acharNoIndice(
  disco: DiscoDoArquivo,
  indice: ReadonlyMap<string, Candidato[]>,
): Achado | null {
  const titulos = titulosDe(disco.titulo)
  if (
    disco.ano === null &&
    disco.artistas.some((a) =>
      titulos.some((t) => chaveDoArtista(a) === chaveDoArtista(t)),
    )
  )
    return null
  const candidatos = titulos.flatMap((t) => indice.get(chaveDoTitulo(t)) ?? [])
  const achado = escolher(disco, [...new Set(candidatos)])
  if (!achado?.certo) return null
  return disco.ano === null || achado.retrato.ano === disco.ano ? achado : null
}
