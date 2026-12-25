import { useQuery } from '@tanstack/react-query'
import { useEscolhasDoAlbum } from '../dados/consultasDoAlbum'
import {
  edicaoExibida,
  edicoesDoAlbum,
  type OpcaoDeEdicao,
} from '../dominio/edicoes'
import { ondeOuvir } from '../dominio/ondeOuvir'
import { escolherLinkDoBotao, linkColadoDa } from '../dominio/spotify'
import { useCorrecoesDoDisco } from '../conta/useCorrecoes'
import { useFontesDaBusca } from './busca/fontes'

/**
 * As edições de um álbum, a exibida e o link do botão (decisão 0024). A
 * exibida é a `pedida` pelo endereço, a preferida do usuário ou a original.
 * Sem `lido`, as edições ou as escolhas ainda não chegaram, ou deram erro.
 */
export function useEdicaoDoAlbum(
  disco: { id: string; data?: string | null },
  pedida?: string | null,
  /** Falso segura o pedido, para outro passar na frente na fila. */
  ativa = true,
) {
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['edicoes', disco.id],
    queryFn: ({ signal }) => musicbrainz.edicoes(disco.id, { signal }),
    enabled: ativa,
  })
  const escolhas = useEscolhasDoAlbum(disco.id)
  const correcoes = useCorrecoesDoDisco(disco.id)
  if (!consulta.data || !escolhas) return { consulta, lido: undefined }

  const id = pedida ?? escolhas.edicaoPreferida
  // O disco pode ter aberto só com o ano (decisão 0055): as edições trazem a
  // data inteira, e a original não muda quando ele chega.
  const daResposta =
    consulta.data.dado[0]?.['release-group']?.['first-release-date']
  const data =
    (daResposta?.length ?? 0) > (disco.data?.length ?? 0)
      ? daResposta
      : disco.data
  const album = edicoesDoAlbum(consulta.data.dado, data, id, correcoes.original)
  const exibida = edicaoExibida(album, id)
  const escolherPara = (opcao: OpcaoDeEdicao) =>
    escolherLinkDoBotao({
      ...album,
      exibida: opcao,
      colado: linkColadoDa(opcao, escolhas.linksColados),
      corrigido: linkColadoDa(opcao, correcoes.links),
    })
  const colado = exibida && linkColadoDa(exibida, escolhas.linksColados)
  const escolha = exibida && escolherPara(exibida)
  const semLink = album.seletor.filter((opcao) => !escolherPara(opcao))
  return {
    consulta,
    lido: {
      original: album.original,
      seletor: album.seletor,
      exibida,
      colado,
      escolha,
      /** Os outros streamings (decisão 0064). */
      outrosLugares: exibida
        ? ondeOuvir({
            edicoes: album.emOrdem,
            exibidas: exibida.equivalentes,
            exibeAOriginal: exibida === album.original,
          })
        : [],
      /**
       * As opções em que o botão não teria o que abrir. Se são todas, a lista
       * fica vazia: a marca não ajudaria a escolher.
       */
      semLink: semLink.length < album.seletor.length ? semLink : [],
    },
  }
}
