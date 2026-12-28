// Primeiras impressões (histórias 30 a 32; decisões 0005 e 0021): as faixas e
// o álbum mais ouvidos do artista, para provar o estilo antes da discografia.

import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { maisOuvido } from '../../dominio/inicio'
import { normalizar } from '../../dominio/texto'
import { useDiscografia } from './useDiscografia'

/**
 * Sem dados ou com o ListenBrainz fora, o bloco não aparece nem avisa. Espera
 * as duas respostas para entrar de uma vez só na página.
 */
export function PrimeirasImpressoes({ mbid }: { mbid: string }) {
  const { listenbrainz } = useFontesDaBusca()
  const consultaDasFaixas = useQuery({
    queryKey: ['faixas-mais-ouvidas', mbid],
    queryFn: ({ signal }) => listenbrainz.faixasMaisOuvidas(mbid, { signal }),
  })
  // O ListenBrainz só diz o nome do disco da faixa: o endereço vem daqui.
  const discografia = useDiscografia(mbid)
  const discos = discografia.data?.discos ?? []
  const deEstudio = discos.filter((d) => d.tipo === 'estudio')
  const ids = deEstudio.map((d) => d.id)
  const consultaDoAlbum = useQuery({
    queryKey: ['escutas-dos-albuns', ids],
    queryFn: ({ signal }) => listenbrainz.escutasDosAlbuns(ids, { signal }),
    enabled: ids.length > 0,
  })
  const enderecoDoDisco = (titulo: string) => {
    const iguais = discos.filter(
      (d) => normalizar(d.titulo) === normalizar(titulo),
    )
    // Um single pode ter o nome do álbum e sair antes dele.
    const disco = iguais.find((d) => d.tipo === 'estudio') ?? iguais[0]
    return disco && `/album/${disco.id}`
  }
  if (
    consultaDasFaixas.isPending ||
    discografia.isPending ||
    consultaDoAlbum.isLoading
  )
    return null

  const faixas = consultaDasFaixas.data?.dado ?? []
  const escutas = consultaDoAlbum.data?.dado
  const album = escutas?.size ? maisOuvido(deEstudio, escutas) : undefined
  if (faixas.length === 0 && !album) return null

  // Só com o álbum, a capa pequena ao lado do título, como no celular.
  const emColuna = faixas.length > 0

  return (
    <section aria-labelledby="impressoes-titulo">
      <h2 id="impressoes-titulo" className="tipo-headline">
        Primeiras impressões
      </h2>
      <p className="mt-2 mb-5 text-tinta-suave">
        O que mais se ouve deste artista.
      </p>
      <div className="flex flex-wrap items-start gap-x-12 gap-y-8">
        {faixas.length > 0 && (
          <div className="min-w-0 flex-[1_1_20rem]">
            <h3 className="mb-2 text-sm font-semibold text-tinta-suave">
              {faixas.length === 1 ? 'Faixa' : 'Faixas'}
            </h3>
            <ol className="divide-y divide-linha border-y border-linha">
              {faixas.map((faixa, i) => (
                <li
                  key={faixa.id}
                  className="flex min-h-14 items-center gap-4 px-2 py-2"
                >
                  <span
                    aria-hidden="true"
                    className="w-4 flex-none text-right text-sm text-tinta-suave tabular-nums"
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-semibold break-words">
                      {faixa.titulo}
                    </span>{' '}
                    {faixa.disco && (
                      <NomeDoDisco
                        titulo={faixa.disco}
                        endereco={enderecoDoDisco(faixa.disco)}
                      />
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {album && (
          <div
            className={`max-w-full flex-none max-[760px]:w-full ${emColuna ? 'w-60' : ''}`}
          >
            <h3 className="mb-2 text-sm font-semibold text-tinta-suave">
              Álbum
            </h3>
            <Link
              to={`/album/${album.id}`}
              className={`group flex no-underline ${emColuna ? 'flex-col gap-1 max-[760px]:flex-row max-[760px]:items-center max-[760px]:gap-4' : 'items-center gap-4'}`}
            >
              <Capa
                titulo={album.titulo}
                releaseGroup={album.id}
                className={`transition-opacity group-hover:opacity-85 ${emColuna ? 'mb-1.5 w-full max-[760px]:mb-0 max-[760px]:w-24' : 'w-24'}`}
              />
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold break-words group-hover:underline">
                  {album.titulo}
                </span>{' '}
                {album.ano !== null && (
                  <span className="block text-sm text-tinta-suave tabular-nums">
                    {album.ano}
                  </span>
                )}
              </span>
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

/** O disco da faixa, com o link quando ele está na discografia. */
function NomeDoDisco({
  titulo,
  endereco,
}: {
  titulo: string
  endereco: string | undefined
}) {
  const classes = 'text-sm break-words text-tinta-suave'
  return endereco ? (
    <Link
      to={endereco}
      className={`relative inline-block underline decoration-contorno/60 decoration-1 underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3 hover:decoration-destaque ${classes}`}
    >
      {titulo}
    </Link>
  ) : (
    <span className={`block ${classes}`}>{titulo}</span>
  )
}
