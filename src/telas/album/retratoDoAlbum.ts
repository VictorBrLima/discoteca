import type { AlbumMB } from '../../api/musicbrainz'
import type { RetratoDeAlbum } from '../../dados/banco'
import { retratoDoDisco } from '../../dominio/registro'

/** O álbum como o registro o guarda, com o crédito inteiro. */
export function retratoDoAlbum(id: string, album: AlbumMB): RetratoDeAlbum {
  const creditos = album['artist-credit'] ?? []
  return retratoDoDisco(
    { id, titulo: album.title, data: album['first-release-date'] },
    creditos.map((c) => c.name + (c.joinphrase ?? '')).join(''),
    creditos[0]?.artist.id ?? '',
  )
}
