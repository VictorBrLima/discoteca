import { Link } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { Capa } from '../../componentes/Capa'
import { enderecoDaAba } from './abas'
import { FichaDoArtista } from './FichaDoArtista'
import { JornadaNaVisaoGeral } from './Jornada'
import { useDiscografia } from './useDiscografia'

interface Props {
  mbid: string
  artista?: ArtistaMB
}

/**
 * Visão geral (decisão 0017): à esquerda, o disco da vez, ou o convite para
 * começar a jornada, e os discos de estúdio originais em grade de capas; à direita, a Ficha e os links. Até 1180px, a Ficha desce.
 */
export function VisaoGeral({ mbid, artista }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-12 max-[1180px]:grid-cols-1">
      <div className="flex min-w-0 flex-col gap-12">
        <JornadaNaVisaoGeral mbid={mbid} nome={artista?.name} />
        <DiscosDeEstudio mbid={mbid} nome={artista?.name} />
      </div>
      {artista && <FichaDoArtista artista={artista} />}
    </div>
  )
}

const GRADE =
  'grid grid-cols-6 gap-5 max-[1180px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] max-[760px]:grid-cols-2 max-[760px]:gap-4'

function DiscosDeEstudio({ mbid, nome }: { mbid: string; nome?: string }) {
  const consulta = useDiscografia(mbid)
  const estudio = consulta.data?.discos.filter((d) => d.tipo === 'estudio')

  return (
    <section aria-labelledby="discos-de-estudio" className="min-w-0">
      <h2 id="discos-de-estudio" className="mb-6 tipo-headline">
        Discos de estúdio
      </h2>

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
          {estudio.map((disco, i) => (
            <li key={disco.id}>
              <Link
                to={`/album/${disco.id}`}
                aria-label={[disco.titulo, `disco ${i + 1}`, disco.ano]
                  .filter((parte) => parte !== null)
                  .join(', ')}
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
                {/* O número da carreira, o mesmo Nº da Discografia (F4). */}
                <span className="text-sm text-tinta-suave tabular-nums">
                  {disco.ano !== null ? `${i + 1} · ${disco.ano}` : i + 1}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
