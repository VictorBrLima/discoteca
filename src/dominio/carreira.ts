// Artista a fundo (Fase 4, docs/fase-4.md): prêmios, participações, estudo
// do artista e o que a jornada completa devolve (viradas, ranking e
// ramificações). Funções puras sobre o que as fontes e o banco trazem.

import type {
  ArtistaMB,
  GrupoComCreditoMB,
  RelacaoDoArtistaMB,
} from '../api/musicbrainz'
import type { PremioDoArtista } from '../api/wikidata'
import type { Favorita } from '../dados/banco'
import type { ArtigoLido, Secao } from './artigo'
import { LIMITE_DO_NOME_DA_LISTA } from './colecoes'
import { compararDatas } from './datas'
import { discosDaDiscografia, type DiscoDoArtista } from './discografia'
import { compararNomes, normalizar } from './texto'

// ---------------------------------------------------------------- Prêmios

/**
 * Sem repetir (o mesmo prêmio, ano e obra vem uma vez por qualificador), os
 * mais recentes primeiro e os sem ano no fim; no mesmo ano, os prêmios antes
 * das indicações.
 */
export function premiosOrdenados(
  premios: readonly PremioDoArtista[],
): PremioDoArtista[] {
  const vistos = new Set<string>()
  return premios
    .filter((p) => {
      if (!p.nome) return false
      const chave = `${p.tipo}|${p.id}|${p.ano}|${p.obra}`
      if (vistos.has(chave)) return false
      vistos.add(chave)
      return true
    })
    .sort(
      (a, b) =>
        (b.ano ?? -Infinity) - (a.ano ?? -Infinity) ||
        (a.tipo === b.tipo ? 0 : a.tipo === 'premio' ? -1 : 1) ||
        compararNomes(a.nome ?? '', b.nome ?? ''),
    )
}

/**
 * Os prêmios que podem aparecer (opinião própria primeiro): os da carreira e os
 * de discos liberados. O prêmio de um disco ainda não ouvido fica trancado, como
 * na página do disco. O Wikidata só dá o título da obra: um single de mesmo nome
 * não tranca, porque o prêmio da música não aparece em página nenhuma.
 */
export function separarPremios(
  premios: readonly PremioDoArtista[],
  discos: readonly DiscoDoArtista[],
  liberados: ReadonlySet<string>,
): { abertos: PremioDoArtista[]; trancados: number } {
  const porTitulo = new Map<string, DiscoDoArtista[]>()
  for (const disco of discos) {
    if (disco.tipo === 'single') continue
    const titulo = normalizar(disco.titulo)
    porTitulo.set(titulo, [...(porTitulo.get(titulo) ?? []), disco])
  }
  const abertos = premios.filter(({ obra }) => {
    const doTitulo = obra ? porTitulo.get(normalizar(obra)) : undefined
    return !doTitulo || doTitulo.some((d) => liberados.has(d.id))
  })
  return { abertos, trancados: premios.length - abertos.length }
}

// ---------------------------------------------------------- Participações

export interface Participacao {
  disco: DiscoDoArtista
  /** O crédito completo: "Thom Yorke feat. Radiohead". */
  credito: string
}

/** Os álbuns em que o artista aparece, mas não no primeiro crédito. */
export function participacoesDoArtista(
  grupos: readonly GrupoComCreditoMB[],
  mbid: string,
): Participacao[] {
  const deOutros = grupos.filter(
    (g) => (g['artist-credit']?.[0]?.artist.id ?? mbid) !== mbid,
  )
  const creditos = new Map(
    deOutros.map((g) => [
      g.id,
      (g['artist-credit'] ?? [])
        .map((c) => `${c.name}${c.joinphrase ?? ''}`)
        .join(''),
    ]),
  )
  return discosDaDiscografia(deOutros).map((disco) => ({
    disco,
    credito: creditos.get(disco.id) ?? '',
  }))
}

// ------------------------------------------------------------------ Estudo

export interface FaseDaCarreira {
  titulo: string
  texto: string
}

export interface EstudoDoArtista {
  fases: FaseDaCarreira[]
  /** Até dois parágrafos; vazio quando o artigo não tem a parte. */
  influencias: string[]
  legado: string[]
}

const HISTORIA = /hist[oó]ri|carreira|trajet|history|career|biograph/i
const INFLUENCIAS = /influ[eê]ncia|influences/i
const ESTILO = /estilo|sonoridade|style|artistry/i
const LEGADO =
  /legado|legacy|reconhecimento|recognition|impact|influ[eê]ncia|influence/i

/** Frases por fase: o começo da história, não o parágrafo inteiro. */
const FRASES_DA_FASE = 3

/** As primeiras frases do texto; o ponto de uma sigla pode cortar antes. */
export function primeirasFrases(texto: string, quantas: number): string {
  const frases = texto.split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ú"“'(])/u)
  return frases.slice(0, quantas).join(' ')
}

function paragrafos(secoes: readonly Secao[], quantos: number): string[] {
  return secoes
    .flatMap((s) => s.paragrafos)
    .slice(0, quantos)
    .map((p) => primeirasFrases(p, 4))
}

/**
 * O artigo da Biografia organizado em fases (as subseções da história),
 * influências e legado. Influências caem para o estilo quando o artigo não
 * tem uma seção de influências.
 */
export function estudoDoArtista(artigo: ArtigoLido): EstudoDoArtista {
  const { secoes } = artigo
  const inicioDaHistoria = secoes.findIndex(
    (s) => s.nivel === 2 && HISTORIA.test(s.titulo),
  )
  const fases: FaseDaCarreira[] = []
  if (inicioDaHistoria >= 0) {
    const historia = secoes[inicioDaHistoria]
    for (const s of secoes.slice(inicioDaHistoria + 1)) {
      if (s.nivel <= historia.nivel) break
      if (s.nivel === historia.nivel + 1 && s.paragrafos[0])
        fases.push({
          titulo: s.titulo,
          texto: primeirasFrases(s.paragrafos[0], FRASES_DA_FASE),
        })
    }
    if (fases.length === 0 && historia.paragrafos[0])
      fases.push({
        titulo: historia.titulo,
        texto: primeirasFrases(historia.paragrafos[0], FRASES_DA_FASE),
      })
  }
  const com = (padrao: RegExp) => secoes.filter((s) => padrao.test(s.titulo))
  // "Influências" sem "legado" no título; sem nenhuma, o estilo.
  const deInfluencia = com(INFLUENCIAS).filter(
    (s) => !/legado|legacy/i.test(s.titulo),
  )
  const influencias = deInfluencia.length > 0 ? deInfluencia : com(ESTILO)
  const usadas = new Set(influencias)
  return {
    fases,
    influencias: paragrafos(influencias, 2),
    // Uma seção vai para uma parte só: "Legado e influência" é legado.
    legado: paragrafos(
      com(LEGADO).filter((s) => !usadas.has(s)),
      2,
    ),
  }
}

export interface DiscoComNota {
  id: string
  titulo: string
  nota: number | undefined
}

export interface Virada {
  disco: DiscoComNota
  /** O disco com nota anterior, com que a nota foi comparada. */
  anterior: DiscoComNota
  /** Positivo quando subiu. */
  diferenca: number
}

/**
 * Os momentos de virada da jornada, pelas notas do usuário: o disco em que
 * Sua nota mais subiu e o em que mais caiu em relação ao disco anterior com
 * nota, na ordem de lançamento. Sem mudança, nenhum.
 */
export function viradas(discos: readonly DiscoComNota[]): {
  subida: Virada | null
  queda: Virada | null
} {
  const comNota = discos.filter((d) => d.nota !== undefined)
  let subida: Virada | null = null
  let queda: Virada | null = null
  for (let i = 1; i < comNota.length; i++) {
    const diferenca = comNota[i].nota! - comNota[i - 1].nota!
    const virada = { disco: comNota[i], anterior: comNota[i - 1], diferenca }
    if (diferenca > 0 && (!subida || diferenca > subida.diferenca))
      subida = virada
    if (diferenca < 0 && (!queda || diferenca < queda.diferenca)) queda = virada
  }
  return { subida, queda }
}

// ----------------------------------------------------------------- Ranking

export interface DiscoDoRanking {
  id: string
  titulo: string
  data: string | null
  nota: number | undefined
  escutas: number
}

/** Sua nota, depois as escutas, depois a ordem de lançamento. */
export function ordemPelasNotas(
  discos: readonly DiscoDoRanking[],
): DiscoDoRanking[] {
  return [...discos].sort(
    (a, b) =>
      (b.nota ?? -1) - (a.nota ?? -1) ||
      b.escutas - a.escutas ||
      compararDatas(a.data, b.data),
  )
}

/**
 * A ordem salva, com os discos que entraram depois (novas escutas) no fim,
 * pela ordem das notas, e sem os que saíram.
 */
export function aplicarOrdem(
  discos: readonly DiscoDoRanking[],
  salva: readonly string[] | undefined,
): DiscoDoRanking[] {
  const pelasNotas = ordemPelasNotas(discos)
  if (!salva) return pelasNotas
  const porId = new Map(discos.map((d) => [d.id, d]))
  const primeiro = salva.flatMap((id) => {
    const disco = porId.get(id)
    return disco ? [disco] : []
  })
  const naOrdem = new Set(primeiro.map((d) => d.id))
  return [...primeiro, ...pelasNotas.filter((d) => !naOrdem.has(d.id))]
}

// ----------------------------------------------------------- Ramificações

export interface Ramificacao {
  artistaId: string
  nome: string
  /** "Integrante" (a carreira própria) ou "Grupo de Thom Yorke". */
  ligacao: string
}

const membros = (relacoes: readonly RelacaoDoArtistaMB[] | undefined) =>
  (relacoes ?? []).filter((r) => r.type === 'member of band' && r.artist)

/** Os integrantes do grupo, sem repetir, na ordem do MusicBrainz. */
export function integrantes(
  artista: ArtistaMB,
): { id: string; nome: string }[] {
  const vistos = new Map<string, string>()
  for (const r of membros(artista.relations))
    if (r.direction === 'backward' && !vistos.has(r.artist!.id))
      vistos.set(r.artist!.id, r.artist!.name)
  return [...vistos].map(([id, nome]) => ({ id, nome }))
}

/**
 * Por onde seguir depois de completar: os integrantes (carreira própria) e
 * os outros grupos deles. Um artista solo mostra os grupos de que fez parte.
 * Ficam de fora o próprio artista e os nomes antigos dele (artist rename).
 */
export function ramificacoes(
  artista: ArtistaMB,
  dosIntegrantes: ReadonlyMap<string, ArtistaMB>,
): Ramificacao[] {
  const fora = new Set([
    artista.id,
    ...(artista.relations ?? [])
      .filter((r) => r.type === 'artist rename' && r.artist)
      .map((r) => r.artist!.id),
  ])
  const lista: Ramificacao[] = []
  const incluir = (r: Ramificacao) => {
    if (fora.has(r.artistaId)) return
    fora.add(r.artistaId)
    lista.push(r)
  }
  const doGrupo = integrantes(artista)
  if (doGrupo.length === 0) {
    for (const r of membros(artista.relations))
      if (r.direction === 'forward')
        incluir({
          artistaId: r.artist!.id,
          nome: r.artist!.name,
          ligacao: 'Grupo',
        })
    return lista
  }
  for (const { id, nome } of doGrupo)
    incluir({ artistaId: id, nome, ligacao: 'Integrante' })
  for (const { id, nome } of doGrupo)
    for (const r of membros(dosIntegrantes.get(id)?.relations))
      if (r.direction === 'forward')
        incluir({
          artistaId: r.artist!.id,
          nome: r.artist!.name,
          ligacao: `Grupo de ${nome}`,
        })
  return lista
}

// ------------------------------------------------------------ Melhores de

/** "Melhores de Radiohead", cortado no limite do nome da lista. */
export function nomeDosMelhores(artista: string): string {
  const nome = `Melhores de ${artista.trim()}`
  const letras = [...nome]
  return letras.length > LIMITE_DO_NOME_DA_LISTA
    ? `${letras.slice(0, LIMITE_DO_NOME_DA_LISTA - 1).join('')}…`
    : nome
}

/** "2.5" vem depois de "1.12": o disco, depois a faixa, como números. */
function compararPosicoes(a: string, b: string): number {
  const [da, fa] = a.split('.').map(Number)
  const [db, fb] = b.split('.').map(Number)
  return (da || 0) - (db || 0) || (fa || 0) - (fb || 0)
}

/**
 * As faixas ♥ do artista para a lista Melhores de: uma por gravação, em
 * ordem de lançamento do disco e de posição da faixa nele.
 */
export function faixasDosMelhores<
  T extends Pick<Favorita, 'gravacaoId' | 'albumId' | 'retrato'>,
>(favoritas: readonly T[], artistaId: string): T[] {
  const vistas = new Set<string>()
  const data = (f: T) =>
    f.retrato.album.data ??
    (f.retrato.album.ano === null ? null : String(f.retrato.album.ano))
  return favoritas
    .filter((f) => {
      if (f.retrato.album.artistaId !== artistaId) return false
      if (vistas.has(f.gravacaoId)) return false
      vistas.add(f.gravacaoId)
      return true
    })
    .sort(
      (a, b) =>
        compararDatas(data(a), data(b)) ||
        a.albumId.localeCompare(b.albumId) ||
        compararPosicoes(a.retrato.posicao, b.retrato.posicao),
    )
}
