// Link do Spotify (fase-1.md, Regras de domínio). `normalizarLinkSpotify` é
// o `cleanSpotify` do protótipo, mais rígido em dois pontos: o link precisa
// começar no endereço do Spotify e o ID precisa ter exatamente 22 caracteres.

import type { RelacaoMB } from '../api/musicbrainz'

const LINK =
  /^(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z]{2}\/)?album\/([A-Za-z0-9]{22})(?:[/?#].*)?$/
const URI = /^spotify:album:([A-Za-z0-9]{22})$/

/** Devolve `https://open.spotify.com/album/<id>`, ou null se não for álbum. */
export function normalizarLinkSpotify(
  texto: string | null | undefined,
): string | null {
  const limpo = (texto ?? '').trim()
  const id = LINK.exec(limpo)?.[1] ?? URI.exec(limpo)?.[1]
  return id ? `https://open.spotify.com/album/${id}` : null
}

/** O primeiro link de álbum do Spotify entre as relações da edição. */
export function linkDaEdicao(edicao: {
  relations?: RelacaoMB[]
}): string | null {
  for (const relacao of edicao.relations ?? []) {
    const link = normalizarLinkSpotify(relacao.url?.resource)
    if (link) return link
  }
  return null
}
