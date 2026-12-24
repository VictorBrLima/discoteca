// A conferência dos lançamentos dos artistas seguidos (Fase 7, decisão 0036).
// Roda no app e no service worker: por isso não importa nada do React.

import type { AlbumDaBuscaMB, MusicBrainz } from '../api/musicbrainz'
import {
  DIAS_DE_AVISO,
  hojeConfere,
  juntarAvisos,
  type AvisoDeLancamento,
  type DiscoQueSaiu,
  type LancamentosAvisados,
} from '../dominio/avisos'
import { ARTISTAS_DOS_LANCAMENTOS } from '../dominio/inicio'
import { somarDias } from '../dominio/novidades'
import { hojeLocal } from '../dominio/registro'
import type { BancoDoUsuario } from './banco'

const credito = (album: AlbumDaBuscaMB) =>
  (album['artist-credit'] ?? [])
    .map((c) => c.name + (c.joinphrase ?? ''))
    .join('')

function discoQueSaiu(
  album: AlbumDaBuscaMB,
  seguidos: ReadonlySet<string>,
): DiscoQueSaiu | undefined {
  const data = album['first-release-date']
  if (!data || data.length < 10) return undefined
  const creditos = album['artist-credit'] ?? []
  const artista = creditos.find((c) => seguidos.has(c.artist.id)) ?? creditos[0]
  if (!artista) return undefined
  return {
    albumId: album.id,
    titulo: album.title,
    artista: credito(album),
    artistaId: artista.artist.id,
    data,
  }
}

/**
 * Confere os lançamentos dos artistas seguidos, no máximo a cada 6 horas, e
 * guarda os avisos. Devolve só os discos novos desta conferência.
 */
export async function conferirLancamentos({
  banco,
  musicbrainz,
  agora = new Date(),
}: {
  banco: BancoDoUsuario
  musicbrainz: Pick<MusicBrainz, 'lancamentosDosArtistas'>
  agora?: Date
}): Promise<AvisoDeLancamento[]> {
  const [seguidos, linha] = await Promise.all([
    banco.seguidos.toArray(),
    banco.configuracoes.get('lancamentosAvisados'),
  ])
  const guardado = linha?.valor as LancamentosAvisados | undefined
  const ids = [...seguidos]
    .sort((a, b) => b.seguidoEm.localeCompare(a.seguidoEm))
    .slice(0, ARTISTAS_DOS_LANCAMENTOS)
    .map((s) => s.artistaId)
  if (ids.length === 0 || !hojeConfere(guardado, agora, ids)) return []
  const hoje = hojeLocal(agora)
  const { dado, erro } = await musicbrainz.lancamentosDosArtistas(
    ids,
    somarDias(hoje, -DIAS_DE_AVISO),
    hoje,
    { prioridade: 'baixa' },
  )
  // Com a rede falhando, a resposta é a antiga: não conta como conferência,
  // e a próxima tentativa não espera as 6 horas.
  if (erro) throw erro
  const deles = new Set(ids)
  const discos = dado.flatMap((a) => discoQueSaiu(a, deles) ?? [])
  // Lê de novo dentro da transação: o app e o service worker podem conferir
  // ao mesmo tempo, e um não apaga o que o outro achou.
  return banco.transaction('rw', banco.configuracoes, async () => {
    const atual = (await banco.configuracoes.get('lancamentosAvisados'))
      ?.valor as LancamentosAvisados | undefined
    const { guardar, novos } = juntarAvisos(atual, discos, hoje, agora, ids)
    await banco.configuracoes.put({
      chave: 'lancamentosAvisados',
      valor: guardar,
    })
    return novos
  })
}
