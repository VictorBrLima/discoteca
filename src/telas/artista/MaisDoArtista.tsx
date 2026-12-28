import type { ArtistaMB } from '../../api/musicbrainz'
import { MenuDeAcoes, type Acao } from '../../componentes/MenuDeAcoes'
import { useFaltasDoArtista } from './useFaltasDoArtista'
import { useFotoDoArtista } from './useFotoDoArtista'

/** A linha com o autor da foto, no fim da página do artista. */
export const ID_DO_CREDITO = 'credito-da-foto'

/** O "···" do artista no celular (decisão 0094); sem nada a oferecer, some. */
export function MaisDoArtista({
  mbid,
  nome,
  lido,
}: {
  mbid: string
  nome: string
  lido?: ArtistaMB
}) {
  const faltas = useFaltasDoArtista(mbid, lido)
  const { foto } = useFotoDoArtista(mbid)
  const acoes: Acao[] = []
  if (faltas && faltas.aPreencher.length > 0)
    acoes.push({
      nome: 'Completar os dados do artista',
      para: `/completar/${mbid}`,
    })
  if (foto)
    acoes.push({
      nome: 'Autor e licença da foto',
      escolher: () => {
        const credito = document.getElementById(ID_DO_CREDITO)
        credito?.scrollIntoView({ block: 'center' })
        credito?.focus({ preventScroll: true })
      },
    })
  if (acoes.length === 0) return null
  return <MenuDeAcoes titulo={nome} acoes={acoes} naFaixa />
}
