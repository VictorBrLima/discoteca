// Transforma uma lista curada de discos (artista, título e ano) numa trilha de
// gênero com os ids do MusicBrainz (decisões 0034 e 0059). A rede chega como
// dependência; a linha de comando é scripts/resolver-trilhas.mjs.
//
// Um disco só entra se a busca achar um álbum de mesmo nome, do mesmo
// artista e de um ano próximo, e se o Wikidata levar a um artigo dele, ou do
// artista, na Wikipedia: é a fonte citada. O resto sai no relatório.

import type { DiscoDaTrilha, Trilha } from '../../src/dominio/trilhas.ts'
import { normalizar } from '../../src/dominio/texto.ts'
import { INTERVALO, obterJson, type Rede } from '../rede.ts'

export interface DiscoCurado {
  artista: string
  titulo: string
  ano: number
  subgenero: string
  porque: string
  /** Aceita um disco ao vivo, que no gênero vale como o original. */
  aoVivo?: boolean
  /** Tipo secundário que o MusicBrainz dá ao disco por engano, como "Audiobook". */
  tipoErrado?: string
}

export interface TrilhaCurada extends Omit<Trilha, 'discos'> {
  discos: DiscoCurado[]
}

export interface Resultado {
  trilha: Trilha
  /** Um motivo por disco que ficou de fora. */
  fora: string[]
}

interface GrupoMB {
  id: string
  title: string
  'first-release-date'?: string
  'secondary-types'?: string[]
  'artist-credit'?: { name: string; artist: { id: string; name: string } }[]
}
interface RespostaDoWikidata {
  results: { bindings: { id: { value: string } }[] }
}

const MB = 'https://musicbrainz.org/ws/2'
/** O ano da curadoria pode ser o da gravação: a data vem do MusicBrainz. */
const FOLGA_DE_ANOS = 1

/** Cada busca leva alguns discos: o MusicBrainz recusa boa parte dos pedidos. */
const DISCOS_POR_BUSCA = 5
/** Palavras que mudam de um crédito para outro ("Os Mutantes" e "Mutantes"). */
const PALAVRAS_SOLTAS = new Set(['e', 'and', 'os', 'grupo', 'banda'])

const palavras = (nome: string) =>
  normalizar(nome)
    .split(' ')
    .filter((p) => p && !PALAVRAS_SOLTAS.has(p))

const aspas = (texto: string) => `"${texto.replace(/["\\]/g, ' ').trim()}"`

export function urlDaBusca(discos: readonly DiscoCurado[]): string {
  const partes = discos.map(({ titulo, artista }) => {
    // Como estão escritas: a busca não acha "MC's" se o apóstrofo sumir.
    const doArtista = artista.split(/\s+/).filter((p) => palavras(p).length)
    const nome = `(${doArtista.map(aspas).join(' AND ')})`
    // `artist` é o nome como está no crédito; `artistname`, o do cadastro.
    return `(releasegroup:${aspas(titulo)} AND (artist:${nome} OR artistname:${nome}))`
  })
  const busca = `(${partes.join(' OR ')}) AND primarytype:album`
  return `${MB}/release-group?query=${encodeURIComponent(busca)}&fmt=json&limit=100`
}

/** O grupo certo: mesmo nome, mesmo artista e o ano mais próximo; no empate, o mais antigo. */
export function escolherGrupo(
  disco: DiscoCurado,
  grupos: readonly GrupoMB[],
): GrupoMB | undefined {
  const distancia = (g: GrupoMB) =>
    Math.abs(Number(g['first-release-date']?.slice(0, 4)) - disco.ano)
  return grupos
    .filter((g) => {
      const tipos = g['secondary-types'] ?? []
      const creditados = (g['artist-credit'] ?? []).flatMap((c) =>
        palavras(`${c.name} ${c.artist.name}`),
      )
      return (
        normalizar(g.title) === normalizar(disco.titulo) &&
        palavras(disco.artista).every((p) => creditados.includes(p)) &&
        distancia(g) <= FOLGA_DE_ANOS &&
        tipos.every(
          (t) => (t === 'Live' && disco.aoVivo) || t === disco.tipoErrado,
        )
      )
    })
    .sort(
      (a, b) =>
        distancia(a) - distancia(b) ||
        a['first-release-date']!.localeCompare(b['first-release-date']!),
    )[0]
}

/** Dos discos e artistas dados, os que têm artigo na Wikipedia, em português ou em inglês. */
export function urlDosArtigos(ids: readonly string[]): string {
  // P436 é o id do disco no MusicBrainz; P434, o do artista.
  const consulta = `SELECT DISTINCT ?id WHERE {
  VALUES ?id { ${ids.map(aspas).join(' ')} }
  VALUES ?wiki { <https://pt.wikipedia.org/> <https://en.wikipedia.org/> }
  ?item wdt:P436|wdt:P434 ?id .
  ?artigo schema:about ?item ; schema:isPartOf ?wiki .
}`
  return `https://query.wikidata.org/sparql?query=${encodeURIComponent(consulta)}&format=json`
}

export async function resolverTrilha(
  curada: TrilhaCurada,
  rede: Rede,
): Promise<Resultado> {
  const fora: string[] = []
  const pedir = async <T>(url: string) => {
    const resposta = await obterJson<T>(url, rede)
    await rede.esperar(INTERVALO)
    return resposta
  }
  const achados: { disco: DiscoCurado; grupo: GrupoMB; artistaId: string }[] =
    []
  for (let i = 0; i < curada.discos.length; i += DISCOS_POR_BUSCA) {
    const lote = curada.discos.slice(i, i + DISCOS_POR_BUSCA)
    const { 'release-groups': grupos = [] } = await pedir<{
      'release-groups'?: GrupoMB[]
    }>(urlDaBusca(lote))
    for (const disco of lote) {
      const grupo = escolherGrupo(disco, grupos)
      const artistaId = grupo?.['artist-credit']?.[0]?.artist.id
      if (!grupo || !artistaId)
        fora.push(`${nomeDe(disco)}: não achei no MusicBrainz`)
      else if (achados.some((a) => a.grupo.id === grupo.id))
        fora.push(`${nomeDe(disco)}: repetido`)
      else achados.push({ disco, grupo, artistaId })
    }
  }
  const comArtigo = new Set<string>()
  if (achados.length > 0) {
    const ids = new Set(achados.flatMap((a) => [a.grupo.id, a.artistaId]))
    const { results } = await pedir<RespostaDoWikidata>(urlDosArtigos([...ids]))
    for (const { id } of results.bindings) comArtigo.add(id.value)
  }
  const discos: DiscoDaTrilha[] = []
  for (const { disco, grupo, artistaId } of achados) {
    const fonte = comArtigo.has(grupo.id)
      ? 'Artigo do disco na Wikipedia'
      : comArtigo.has(artistaId)
        ? 'Artigo do artista na Wikipedia'
        : undefined
    if (!fonte) {
      fora.push(`${nomeDe(disco)}: sem artigo na Wikipedia para citar`)
      continue
    }
    const data = grupo['first-release-date']!
    discos.push({
      albumId: grupo.id,
      titulo: grupo.title,
      artista: disco.artista,
      artistaId,
      data,
      decada: Math.floor(Number(data.slice(0, 4)) / 10) * 10,
      subgenero: disco.subgenero,
      porque: disco.porque,
      fonte,
    })
  }
  discos.sort((a, b) => a.data.localeCompare(b.data))
  return { trilha: { ...curada, discos }, fora }
}

const nomeDe = (d: DiscoCurado) => `${d.artista} — ${d.titulo} (${d.ano})`
