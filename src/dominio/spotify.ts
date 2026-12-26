// Link do Spotify (fase-1.md, Regras de domínio). `normalizarLinkSpotify` é
// o `cleanSpotify` do protótipo, mais rígido em dois pontos: o link precisa
// começar no endereço do Spotify e o ID precisa ter exatamente 22 caracteres.

import type { RelacaoMB } from '../api/musicbrainz'
import type { EdicaoDoAlbum, OpcaoDeEdicao } from './edicoes'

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

/** O primeiro link de álbum do Spotify da edição, sem os encerrados. */
export function linkDaEdicao(edicao: {
  relations?: RelacaoMB[]
}): string | null {
  for (const relacao of edicao.relations ?? []) {
    if (relacao.ended) continue
    const link = normalizarLinkSpotify(relacao.url?.resource)
    if (link) return link
  }
  return null
}

/** O link colado para a edição ou para uma que o seletor junta com ela. */
export function linkColadoDa(
  opcao: OpcaoDeEdicao,
  colados: ReadonlyArray<{ edicaoId: string; url: string }>,
): string | null {
  return (
    colados.find((l) => opcao.equivalentes.includes(l.edicaoId))?.url ?? null
  )
}

export interface EscolhaDoLink {
  url: string
  /** Só `outra-edicao` pede aviso; `mesmo-disco` é o original em digital. */
  origem: 'colado' | 'comunidade' | 'edicao' | 'mesmo-disco' | 'outra-edicao'
  /** A edição de onde o link veio; em `outra-edicao`, é a do aviso. */
  edicao: EdicaoDoAlbum
}

/**
 * O link do botão "Ouvir no Spotify", nesta ordem: o colado para a edição
 * exibida; o que a comunidade corrigiu; o do MusicBrainz da edição exibida; se a exibida for a original,
 * o do mesmo disco relançado ou, sem ele, o da edição mais antiga que tiver,
 * com a edição para o aviso. Sem nenhum, null: o botão nunca vira busca.
 */
export function escolherLinkDoBotao(album: {
  exibida: EdicaoDoAlbum
  original: EdicaoDoAlbum | null
  maisAntigaComLink: EdicaoDoAlbum | null
  /** O link colado para a edição exibida; cada edição guarda o seu (F1-7). */
  colado?: string | null
  /** O link que uma correção aceita pôs na edição exibida (decisão 0063). */
  corrigido?: string | null
}): EscolhaDoLink | null {
  const { exibida, original, maisAntigaComLink } = album

  const colado = normalizarLinkSpotify(album.colado)
  if (colado) return { url: colado, origem: 'colado', edicao: exibida }

  const corrigido = normalizarLinkSpotify(album.corrigido)
  if (corrigido)
    return { url: corrigido, origem: 'comunidade', edicao: exibida }

  if (exibida.link)
    return { url: exibida.link, origem: 'edicao', edicao: exibida }

  if (exibida.edicao.id === original?.edicao.id && maisAntigaComLink?.link)
    return {
      url: maisAntigaComLink.link,
      origem: maisAntigaComLink.marca === null ? 'mesmo-disco' : 'outra-edicao',
      edicao: maisAntigaComLink,
    }

  return null
}
