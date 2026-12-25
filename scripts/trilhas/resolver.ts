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
interface ComRelacoes {
  relations?: { type: string; url?: { resource: string } }[]
}

const MB = 'https://musicbrainz.org/ws/2'
/** O ano da curadoria pode ser o da gravação: a data vem do MusicBrainz. */
const FOLGA_DE_ANOS = 1

const aspas = (texto: string) => `"${texto.replace(/["\\]/g, ' ').trim()}"`

export function urlDaBusca({ titulo, artista }: DiscoCurado): string {
  const busca = `releasegroup:${aspas(titulo)} AND artist:${aspas(artista)} AND primarytype:album`
  return `${MB}/release-group?query=${encodeURIComponent(busca)}&fmt=json&limit=25`
}

/** O grupo certo: mesmo nome, mesmo artista, ano próximo; o mais antigo. */
export function escolherGrupo(
  disco: DiscoCurado,
  grupos: readonly GrupoMB[],
): GrupoMB | undefined {
  return grupos
    .filter((g) => {
      const ano = Number(g['first-release-date']?.slice(0, 4))
      const tipos = g['secondary-types'] ?? []
      const creditos = g['artist-credit'] ?? []
      const nomes = [
        ...creditos.flatMap((c) => [c.name, c.artist.name]),
        creditos.map((c) => c.name).join(' & '),
      ].map(normalizar)
      return (
        normalizar(g.title) === normalizar(disco.titulo) &&
        nomes.includes(normalizar(disco.artista)) &&
        Math.abs(ano - disco.ano) <= FOLGA_DE_ANOS &&
        tipos.every((t) => t === 'Live' && disco.aoVivo)
      )
    })
    .sort((a, b) =>
      a['first-release-date']!.localeCompare(b['first-release-date']!),
    )[0]
}

/** O artigo na Wikipedia, em português ou em inglês, pelo Wikidata. */
async function temArtigo(
  caminho: string,
  pedir: <T>(url: string) => Promise<T>,
): Promise<boolean> {
  const { relations } = await pedir<ComRelacoes>(
    `${MB}/${caminho}?inc=url-rels&fmt=json`,
  )
  const id = relations
    ?.find((r) => r.type === 'wikidata')
    ?.url?.resource.match(/Q\d+$/)?.[0]
  if (!id) return false
  const { entities } = await pedir<{
    entities?: Record<string, { sitelinks?: Record<string, unknown> }>
  }>(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${id}&props=sitelinks&sitefilter=ptwiki%7Cenwiki&format=json`,
  )
  return Object.keys(entities?.[id]?.sitelinks ?? {}).length > 0
}

export async function resolverTrilha(
  curada: TrilhaCurada,
  rede: Rede,
): Promise<Resultado> {
  const discos: DiscoDaTrilha[] = []
  const fora: string[] = []
  const pedir = async <T>(url: string) => {
    const resposta = await obterJson<T>(url, rede)
    await rede.esperar(INTERVALO)
    return resposta
  }
  for (const disco of curada.discos) {
    const nome = `${disco.artista} — ${disco.titulo} (${disco.ano})`
    const { 'release-groups': grupos = [] } = await pedir<{
      'release-groups'?: GrupoMB[]
    }>(urlDaBusca(disco))
    const grupo = escolherGrupo(disco, grupos)
    const credito = grupo?.['artist-credit']?.[0]
    if (!grupo || !credito) {
      fora.push(`${nome}: não achei no MusicBrainz`)
      continue
    }
    if (discos.some((d) => d.albumId === grupo.id)) {
      fora.push(`${nome}: repetido`)
      continue
    }
    const fonte = (await temArtigo(`release-group/${grupo.id}`, pedir))
      ? 'Artigo do disco na Wikipedia'
      : (await temArtigo(`artist/${credito.artist.id}`, pedir))
        ? 'Artigo do artista na Wikipedia'
        : undefined
    if (!fonte) {
      fora.push(`${nome}: sem artigo na Wikipedia para citar`)
      continue
    }
    const data = grupo['first-release-date']!
    discos.push({
      albumId: grupo.id,
      titulo: grupo.title,
      artista: disco.artista,
      artistaId: credito.artist.id,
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
