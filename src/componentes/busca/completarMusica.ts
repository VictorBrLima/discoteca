import type { QueryClient } from '@tanstack/react-query'
import type { MusicBrainz } from '../../api/musicbrainz'
import { RecusaDoRegistro, type FaixaParaGuardar } from '../../dados/registro'
import { acharFaixa, faixasParaGuardar } from '../../dominio/colecoes'
import { edicaoExibida, edicoesDoAlbum } from '../../dominio/edicoes'
import { faixasDaEdicao } from '../../dominio/faixas'
import { retratoDoAlbum } from '../../telas/album/retratoDoAlbum'
import type { ResultadoDeMusica } from './resultados'

/**
 * A música da busca como o registro a guarda. O resultado não traz a posição
 * nem a data do disco: elas vêm da edição, com as chaves da tela do disco.
 */
export async function completarMusica(
  musica: ResultadoDeMusica,
  consultas: QueryClient,
  musicbrainz: MusicBrainz,
): Promise<FaixaParaGuardar> {
  const edicaoMbid = musica.edicaoMbid || (await original(musica.albumMbid))
  const [edicao, album] = await Promise.all([
    consultas.fetchQuery({
      queryKey: ['faixas', edicaoMbid],
      queryFn: () => musicbrainz.faixas(edicaoMbid),
      staleTime: Infinity,
    }),
    consultas.fetchQuery({
      queryKey: ['album', musica.albumMbid],
      queryFn: () => musicbrainz.album(musica.albumMbid),
      staleTime: Infinity,
    }),
  ])
  const achada = acharFaixa(
    { gravacaoId: musica.mbid, titulo: musica.nome },
    faixasParaGuardar(
      retratoDoAlbum(musica.albumMbid, album.dado),
      edicaoMbid,
      faixasDaEdicao(edicao.dado),
    ),
  )
  if (!achada)
    throw new RecusaDoRegistro('A Discoteca não achou essa faixa no disco.')
  return achada

  async function original(disco: string): Promise<string> {
    const edicoes = (
      await consultas.fetchQuery({
        queryKey: ['edicoes', disco],
        queryFn: () => musicbrainz.edicoes(disco),
        staleTime: Infinity,
      })
    ).dado
    const data = edicoes[0]?.['release-group']?.['first-release-date']
    return edicaoExibida(edicoesDoAlbum(edicoes, data), null)?.edicao.id ?? ''
  }
}
