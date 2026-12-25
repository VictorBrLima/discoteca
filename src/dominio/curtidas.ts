// Trazer as Curtidas do Spotify (Fase 10, decisão 0042): de que disco e de que
// faixa é cada Curtida, pelo ISRC. Funções puras; quem pede e grava é
// src/dados/spotify.ts.

import type { GravacaoDaBuscaMB } from '../api/musicbrainz'
import type { Favorita } from '../dados/banco'
import {
  compararOrigens,
  ehDeVariosArtistas,
  origemDaGravacao,
  versaoDaGravacao,
  type Origem,
} from './musicas'
import { retratoDoDisco } from './registro'
import { mesmoTitulo } from './spotifyFaixas'

/** O que uma favorita precisa: a gravação, o disco, a edição e o retrato. */
export type FaixaDaCurtida = Pick<
  Favorita,
  'gravacaoId' | 'albumId' | 'edicaoId' | 'retrato'
>

/** Um título todo entre parênteses ou só de símbolos compara como está. */
const mesmoNome = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase() || mesmoTitulo(a, b)

interface Candidata {
  gravacao: GravacaoDaBuscaMB
  origem: Origem
}

/**
 * A faixa da Curtida no álbum de origem (o de estúdio mais antigo, como na
 * busca de músicas): uma Curtida de coletânea ou de remaster vira favorita
 * no disco original. null quando não dá para ter certeza: nenhuma gravação
 * com origem (só ao vivo, remix, demo ou discos de vários artistas), o título
 * não bate com o da Curtida (um ISRC trocado no MusicBrainz), duas gravações
 * empatadas em discos diferentes, ou a edição sem a posição da faixa.
 */
export function faixaDaCurtida(
  gravacoes: readonly GravacaoDaBuscaMB[],
  nome: string,
): FaixaDaCurtida | null {
  const candidatas = gravacoes.flatMap((gravacao): Candidata[] => {
    if (gravacao.video) return []
    if (!mesmoNome(gravacao.title, nome)) return []
    if (
      versaoDaGravacao(gravacao.title, gravacao.disambiguation) === 'escondida'
    )
      return []
    const origem = origemDaGravacao(
      (gravacao.releases ?? []).filter((r) => !ehDeVariosArtistas(r)),
    )
    return origem ? [{ gravacao, origem }] : []
  })
  candidatas.sort((a, b) => compararOrigens(a.origem, b.origem))
  const [melhor] = candidatas
  if (!melhor) return null
  const grupo = melhor.origem.edicao['release-group']!
  if (
    candidatas.some(
      ({ origem }) =>
        origem.edicao['release-group']?.id !== grupo.id &&
        compararOrigens(melhor.origem, origem) === 0,
    )
  )
    return null

  const { edicao } = melhor.origem
  const disco = edicao.media?.[0]
  if (!disco) return null
  const posicao = `${disco.position}.${(disco['track-offset'] ?? 0) + 1}`

  // A data do disco: a edição mais antiga dele entre as que vieram.
  const datas = candidatas
    .flatMap((c) => c.gravacao.releases ?? [])
    .filter(
      (r) =>
        r['release-group']?.id === grupo.id &&
        r.date &&
        (!r.status || r.status === 'Official'),
    )
    .map((r) => r.date!)
    .sort((a, b) => (`${a}~` < `${b}~` ? -1 : 1))
  const creditos = edicao['artist-credit'] ?? []
  const album = retratoDoDisco(
    { id: grupo.id, titulo: grupo.title ?? edicao.title, data: datas[0] },
    creditos.map((c) => c.name + (c.joinphrase ?? '')).join(''),
    creditos[0]?.artist?.id ?? '',
  )
  return {
    gravacaoId: melhor.gravacao.id,
    albumId: grupo.id,
    edicaoId: edicao.id,
    retrato: {
      titulo: disco.track?.[0]?.title ?? melhor.gravacao.title,
      posicao,
      album,
    },
  }
}
