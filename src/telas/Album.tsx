import { useQuery } from '@tanstack/react-query'
import { Fragment } from 'react'
import { Link, useParams } from 'react-router'
import { ErroApi } from '../api'
import { AvisoErro } from '../componentes/AvisoErro'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import { NaoEncontrado } from '../componentes/NaoEncontrado'
import { anoDe } from '../dominio/datas'
import { useTituloDaPagina } from '../tituloDaPagina'

// Página mínima do álbum (F1-5, história 14): o destino da busca até a F1-9,
// que traz a capa, as edições, o Spotify, a escuta e as faixas.
export function Album() {
  const { id = '' } = useParams()
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['album', id],
    queryFn: ({ signal }) => musicbrainz.album(id, { signal }),
  })
  const album = consulta.data?.dado
  const naoExiste =
    consulta.error instanceof ErroApi && consulta.error.status === 404
  useTituloDaPagina(naoExiste ? 'Álbum não encontrado' : album?.title)

  if (naoExiste)
    return (
      <NaoEncontrado
        titulo="Álbum não encontrado"
        texto="O MusicBrainz não conhece este endereço de álbum."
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

  const ano = anoDe(album?.['first-release-date'])

  return (
    <section aria-labelledby="album-titulo" aria-busy={!album}>
      <h1
        id="album-titulo"
        tabIndex={-1}
        className={`tipo-display outline-none ${album ? '' : 'text-tinta-suave'}`}
      >
        {album?.title ?? 'Carregando…'}
      </h1>
      {album && (
        <p className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
          {ano !== null && (
            <span className="tipo-numeral max-[760px]:text-[36px]">{ano}</span>
          )}
          <span className="tipo-titulo">
            {/* Cada artista do crédito leva à página dele. */}
            {(album['artist-credit'] ?? []).map((credito) => (
              <Fragment key={credito.artist.id}>
                <Link
                  to={`/artista/${credito.artist.id}`}
                  className="underline decoration-contorno decoration-1 hover:decoration-destaque"
                >
                  {credito.name}
                </Link>
                {credito.joinphrase}
              </Fragment>
            ))}
          </span>
        </p>
      )}
      {album && (
        <p className="mt-8 max-w-[60ch] text-tinta-suave">
          A capa, as faixas e o registro da escuta chegam numa próxima entrega.
        </p>
      )}
    </section>
  )
}
