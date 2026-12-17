import { Link } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { Capa } from '../../componentes/Capa'
import type { DiscoDoArtista } from '../../dominio/discografia'
import { enderecoDaAba } from './abas'
import { FichaDoArtista } from './FichaDoArtista'
import { useDiscografia } from './useDiscografia'

interface Props {
  mbid: string
  artista?: ArtistaMB
}

/**
 * Visão geral (decisão 0017): à esquerda, os discos de estúdio originais em
 * grade de capas; à direita, a Ficha e os links. Até 1180px, a Ficha desce.
 */
export function VisaoGeral({ mbid, artista }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-12 max-[1180px]:grid-cols-1">
      <DiscosDeEstudio mbid={mbid} nome={artista?.name} />
      {artista && <FichaDoArtista artista={artista} />}
    </div>
  )
}

/** "9 discos, de 1993 a 2016"; com um ano só, "em 2001". */
function resumoDosDiscos(discos: readonly DiscoDoArtista[]): string {
  const quantos = discos.length === 1 ? '1 disco' : `${discos.length} discos`
  const anos = discos.map((d) => d.ano).filter((a) => a !== null)
  if (anos.length === 0) return quantos
  const primeiro = Math.min(...anos)
  const ultimo = Math.max(...anos)
  return primeiro === ultimo
    ? `${quantos}, em ${primeiro}`
    : `${quantos}, de ${primeiro} a ${ultimo}`
}

const GRADE =
  'grid grid-cols-6 gap-5 max-[1180px]:grid-cols-3 max-[760px]:grid-cols-2 max-[760px]:gap-4'

function DiscosDeEstudio({ mbid, nome }: { mbid: string; nome?: string }) {
  const consulta = useDiscografia(mbid)
  const estudio = consulta.data?.discos.filter((d) => d.tipo === 'estudio')

  return (
    <section aria-labelledby="discos-de-estudio" className="min-w-0">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="discos-de-estudio" className="tipo-headline">
          Discos de estúdio
        </h2>
        {estudio && estudio.length > 0 && (
          <p className="text-tinta-suave">{resumoDosDiscos(estudio)}</p>
        )}
      </div>

      {consulta.error instanceof ErroApi ? (
        <AvisoErro
          erro={consulta.error}
          temDado={false}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : !estudio ? (
        <>
          <p role="status" className="sr-only">
            Carregando os discos…
          </p>
          <ul aria-hidden="true" className={GRADE}>
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i}>
                <div className="aspect-square rounded-[2px] bg-superficie" />
                <div className="mt-2.5 h-4 w-3/4 rounded-sm bg-superficie" />
              </li>
            ))}
          </ul>
        </>
      ) : estudio.length === 0 ? (
        <div className="max-w-[60ch]">
          <p>
            O MusicBrainz não lista discos de estúdio
            {nome ? ` de ${nome}` : ''}.
          </p>
          <Link
            to={enderecoDaAba(mbid, 'discografia')}
            replace
            className="mt-3 inline-block underline decoration-destaque decoration-1 hover:text-destaque"
          >
            Ver a discografia completa
          </Link>
        </div>
      ) : (
        <ul className={GRADE}>
          {estudio.map((disco) => (
            <li key={disco.id}>
              <Link
                to={`/album/${disco.id}`}
                className="group flex flex-col gap-1 no-underline"
              >
                <Capa
                  titulo={disco.titulo}
                  releaseGroup={disco.id}
                  className="mb-1.5 w-full transition-opacity group-hover:opacity-85"
                />
                <span className="leading-tight font-semibold group-hover:underline">
                  {disco.titulo}
                </span>
                {disco.ano !== null && (
                  <span className="text-sm text-tinta-suave tabular-nums">
                    {disco.ano}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
