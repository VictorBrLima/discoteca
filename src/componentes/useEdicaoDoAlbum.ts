import { useQuery } from '@tanstack/react-query'
import { useEscolhasDoAlbum } from '../dados/consultasDoAlbum'
import { edicaoExibida, edicoesDoAlbum } from '../dominio/edicoes'
import { escolherLinkDoBotao, linkColadoDa } from '../dominio/spotify'
import { useFontesDaBusca } from './busca/fontes'

/**
 * As edições de um álbum, a exibida e o link do botão (decisão 0024). A
 * exibida é a `pedida` pelo endereço, a preferida do usuário ou a original.
 * Sem `lido`, as edições ou as escolhas ainda não chegaram, ou deram erro.
 */
export function useEdicaoDoAlbum(
  disco: { id: string; data?: string | null },
  pedida?: string | null,
) {
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['edicoes', disco.id],
    queryFn: ({ signal }) => musicbrainz.edicoes(disco.id, { signal }),
  })
  const escolhas = useEscolhasDoAlbum(disco.id)
  if (!consulta.data || !escolhas) return { consulta, lido: undefined }

  const id = pedida ?? escolhas.edicaoPreferida
  const album = edicoesDoAlbum(consulta.data.dado, disco.data, id)
  const exibida = edicaoExibida(album, id)
  const colado = exibida && linkColadoDa(exibida, escolhas.linksColados)
  const escolha = exibida && escolherLinkDoBotao({ ...album, exibida, colado })
  return {
    consulta,
    lido: {
      original: album.original,
      seletor: album.seletor,
      exibida,
      colado,
      escolha,
    },
  }
}
