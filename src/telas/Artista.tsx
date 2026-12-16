import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { ErroApi } from '../api'
import { AvisoErro } from '../componentes/AvisoErro'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import { metaDoArtista } from '../componentes/metaDoArtista'
import { NaoEncontrado } from '../componentes/NaoEncontrado'
import { useTituloDaPagina } from '../tituloDaPagina'

// Página provisória do artista (F1-5): o destino da busca até a F1-6, que
// traz o cabeçalho em faixa, a discografia e a Visão geral.
export function Artista() {
  const { mbid = '' } = useParams()
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['artista', mbid],
    queryFn: ({ signal }) => musicbrainz.artista(mbid, { signal }),
  })
  const artista = consulta.data?.dado
  const naoExiste =
    consulta.error instanceof ErroApi && consulta.error.status === 404
  useTituloDaPagina(naoExiste ? 'Artista não encontrado' : artista?.name)

  if (naoExiste)
    return (
      <NaoEncontrado
        titulo="Artista não encontrado"
        texto="O MusicBrainz não conhece este endereço de artista."
      />
    )

  if (consulta.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )

  const meta = artista ? metaDoArtista(artista.country, artista.type) : ''

  return (
    <section aria-labelledby="artista-titulo" aria-busy={!artista}>
      <h1
        id="artista-titulo"
        tabIndex={-1}
        className={`tipo-display outline-none ${artista ? '' : 'text-tinta-suave'}`}
      >
        {artista?.name ?? 'Carregando…'}
      </h1>
      {artista?.disambiguation && (
        <p className="mt-4 tipo-titulo text-tinta-suave">
          {artista.disambiguation}
        </p>
      )}
      {meta && <p className="mt-2 text-tinta-suave">{meta}</p>}
      {artista && (
        <p className="mt-8 max-w-[60ch] text-tinta-suave">
          A discografia em ordem de lançamento chega na próxima entrega.
        </p>
      )}
    </section>
  )
}
