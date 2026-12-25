// Leituras ao vivo do que o usuário guardou sobre um álbum: a edição
// escolhida, os links colados e o ♥ das faixas.

import { useLiveQuery } from 'dexie-react-hooks'
import type { AnotacaoDaFaixa, Favorita, LinkSpotify } from './banco'
import { maisNovoPrimeiro } from '../dominio/registro'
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

/**
 * As notas e anotações que podem cair nas faixas de uma edição, da mais nova
 * à mais antiga, com a regra do ♥ (decisão 0047).
 */
export function useAnotacoesDasFaixas(
  albumId: string,
  gravacoes: readonly string[],
): AnotacaoDaFaixa[] | undefined {
  const banco = useBanco()
  const chave = gravacoes.join(' ')
  return useLiveQuery(async () => {
    const achadas = await banco.anotacoes
      .where('albumId')
      .equals(albumId)
      .or('gravacaoId')
      .anyOf(chave ? chave.split(' ') : [])
      .toArray()
    return achadas.sort((a, b) => maisNovoPrimeiro(a.alteradoEm, b.alteradoEm))
  }, [banco, albumId, chave])
}
