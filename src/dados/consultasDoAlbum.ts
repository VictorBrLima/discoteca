// Leituras ao vivo do que o usuário guardou sobre um álbum: a edição
// escolhida, os links colados e o ♥ das faixas.

import { useLiveQuery } from 'dexie-react-hooks'
import type { Favorita, LinkSpotify } from './banco'
import { useBanco } from './contextoBanco'

export interface EscolhasDoAlbum {
  edicaoPreferida: string | undefined
  linksColados: LinkSpotify[]
}

/** undefined enquanto o banco lê. */
export function useEscolhasDoAlbum(
  albumId: string,
): EscolhasDoAlbum | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [item, linksColados] = await Promise.all([
      banco.biblioteca.get(albumId),
      banco.linksSpotify.where('albumId').equals(albumId).toArray(),
    ])
    return { edicaoPreferida: item?.edicaoPreferida, linksColados }
  }, [banco, albumId])
}

/**
 * Os ♥ que podem cair nas faixas de uma edição: os do álbum e os dados às
 * mesmas gravações em outros discos. `favoritasNaEdicao` diz qual é de qual.
 */
export function useFavoritasDasFaixas(
  albumId: string,
  gravacoes: readonly string[],
): Favorita[] | undefined {
  const banco = useBanco()
  // Uma chave de texto: a lista nova a cada render não refaz a consulta.
  const chave = gravacoes.join(' ')
  return useLiveQuery(
    () =>
      banco.favoritas
        .where('albumId')
        .equals(albumId)
        .or('gravacaoId')
        .anyOf(chave ? chave.split(' ') : [])
        .toArray(),
    [banco, albumId, chave],
  )
}
