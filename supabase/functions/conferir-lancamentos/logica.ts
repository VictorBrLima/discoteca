// A lógica da Edge Function conferir-lancamentos (Fase 9, decisão 0038), sem
// nada do Deno nem da rede: os testes do app (Vitest) a importam. A função é
// publicada sozinha no Supabase, por isso não importa nada de src/; as regras
// seguem as da conferência da Fase 7 (src/dados/conferirLancamentos.ts).

/** Quantos dias para trás um lançamento ainda conta como novo (o do app). */
export const DIAS_DE_AVISO = 14
/** Os artistas mais recentes de cada pessoa que entram (o do app). */
export const ARTISTAS_POR_PESSOA = 25
/** Quantos artistas cabem numa consulta ao MusicBrainz. */
export const ARTISTAS_POR_CONSULTA = 25
/**
 * Quantas consultas cabem numa rodada (uma por segundo, abaixo do tempo da
 * função); além disso, as rodadas seguintes conferem o resto, em rodízio.
 */
export const CONSULTAS_POR_RODADA = 60

/** O id de artista do MusicBrainz: os seguidos vêm do navegador, sem outra checagem. */
const MBID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i

export interface Inscricao {
  endpoint: string
  user_id: string
  ambiente: string
  p256dh: string
  auth: string
}

/** Uma linha de `registros` da tabela seguidos. */
export interface LinhaDeSeguido {
  user_id: string
  ambiente: string
  /** Vem do navegador: pode faltar ou não ser um objeto. */
  dados: { artistaId?: unknown; seguidoEm?: unknown } | null
}

export interface AlbumMB {
  id: string
  title: string
  'first-release-date'?: string
  'secondary-types'?: string[]
  'artist-credit'?: {
    name: string
    joinphrase?: string
    artist: { id: string }
  }[]
}

export interface Disco {
  albumId: string
  titulo: string
  /** O crédito inteiro: "Caetano Veloso & Gilberto Gil". */
  artista: string
  artistaIds: string[]
  data: string
}

export const chaveDaPessoa = (userId: string, ambiente: string) =>
  `${userId}|${ambiente}`

/** Os artistas de cada pessoa (usuário e ambiente), do seguido mais novo. */
export function artistasPorPessoa(
  linhas: readonly LinhaDeSeguido[],
): Map<string, string[]> {
  const grupos = new Map<string, { id: string; em: string }[]>()
  for (const { user_id, ambiente, dados } of linhas) {
    const artistaId = dados?.artistaId
    if (typeof artistaId !== 'string' || !MBID.test(artistaId)) continue
    const chave = chaveDaPessoa(user_id, ambiente)
    const lista = grupos.get(chave) ?? []
    lista.push({
      id: artistaId,
      em: typeof dados?.seguidoEm === 'string' ? dados.seguidoEm : '',
    })
    grupos.set(chave, lista)
  }
  const resultado = new Map<string, string[]>()
  for (const [chave, lista] of grupos)
    resultado.set(
      chave,
      [...lista]
        .sort((a, b) => b.em.localeCompare(a.em))
        .slice(0, ARTISTAS_POR_PESSOA)
        .map((a) => a.id),
    )
  return resultado
}

export function lotes<T>(itens: readonly T[], tamanho: number): T[][] {
  const resultado: T[][] = []
  for (let i = 0; i < itens.length; i += tamanho)
    resultado.push(itens.slice(i, i + tamanho))
  return resultado
}

/** AAAA-MM-DD mais `n` dias (negativo volta), em UTC. */
export function somarDias(dia: string, n: number): string {
  const data = new Date(`${dia}T00:00:00Z`)
  data.setUTCDate(data.getUTCDate() + n)
  return data.toISOString().slice(0, 10)
}

/** O endereço da busca de lançamentos de um lote, como a do app. */
export function enderecoDoLote(
  artistas: readonly string[],
  desde: string,
  ate: string,
): string {
  const busca = new URLSearchParams({
    query: `arid:(${artistas.join(' OR ')}) AND primarytype:album AND firstreleasedate:[${desde} TO ${ate}]`,
    limit: '100',
    fmt: 'json',
  })
  return `https://musicbrainz.org/ws/2/release-group?${busca}`
}

/** Só discos de estúdio com a data completa (o princípio dos originais). */
export function discosDaResposta(albuns: readonly AlbumMB[]): Disco[] {
  return albuns.flatMap((a) => {
    const data = a['first-release-date']
    if (a['secondary-types']?.length || !data || data.length < 10) return []
    const creditos = a['artist-credit'] ?? []
    if (creditos.length === 0) return []
    return [
      {
        albumId: a.id,
        titulo: a.title,
        artista: creditos.map((c) => c.name + (c.joinphrase ?? '')).join(''),
        artistaIds: creditos.map((c) => c.artist.id),
        data,
      },
    ]
  })
}

/** Os discos dos artistas da pessoa que ainda não foram avisados a ela. */
export function novosDaPessoa(
  discos: readonly Disco[],
  artistas: readonly string[],
  enviados: ReadonlySet<string>,
): Disco[] {
  const deles = new Set(artistas)
  const vistos = new Set<string>()
  return discos.filter((d) => {
    if (vistos.has(d.albumId) || enviados.has(d.albumId)) return false
    if (!d.artistaIds.some((id) => deles.has(id))) return false
    vistos.add(d.albumId)
    return true
  })
}

/** O texto do push, como a notificação local (src/dominio/avisos.ts). */
export function textoDoPush(novos: readonly Disco[]): {
  titulo: string
  corpo: string
  endereco: string
} {
  const endereco = '#/novidades'
  if (novos.length === 1) {
    const [disco] = novos
    return {
      titulo: `Disco novo de ${disco.artista}`,
      corpo: disco.titulo,
      endereco,
    }
  }
  const artistas = [...new Set(novos.map((n) => n.artista))]
  return {
    titulo: `${novos.length} discos novos`,
    corpo:
      artistas.length <= 2
        ? artistas.join(' e ')
        : `${artistas.slice(0, 2).join(', ')} e mais ${artistas.length - 2}`,
    endereco,
  }
}

/** O serviço de push respondeu que a inscrição não vale mais. */
export const inscricaoVencida = (status: number | undefined) =>
  status === 404 || status === 410

/**
 * As consultas desta rodada: todas, se cabem; se não, uma janela que anda a
 * cada hora, para todo mundo ser conferido em algumas horas.
 */
export function janelaDeLotes<T>(todos: readonly T[], hora: number): T[] {
  if (todos.length <= CONSULTAS_POR_RODADA) return [...todos]
  const voltas = Math.ceil(todos.length / CONSULTAS_POR_RODADA)
  const inicio = (hora % voltas) * CONSULTAS_POR_RODADA
  return todos.slice(inicio, inicio + CONSULTAS_POR_RODADA)
}

const SERVICOS_DE_PUSH = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
]

/** Só os serviços de push dos navegadores (a mesma regra do banco). */
export function endpointPermitido(endpoint: string): boolean {
  try {
    const u = new URL(endpoint)
    return (
      u.protocol === 'https:' &&
      u.port === '' &&
      !u.username &&
      !u.password &&
      SERVICOS_DE_PUSH.some((h) => h.test(u.hostname))
    )
  } catch {
    return false
  }
}

/** Compara o segredo sem dizer, pelo tempo, quanto dele acertou. */
export function iguaisEmTempoConstante(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  let diferenca = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++)
    diferenca |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diferenca === 0
}
