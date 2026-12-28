import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { Capa } from '../../componentes/Capa'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { Esqueleto } from '../../componentes/Esqueleto'
import { useAdiantarDiscos } from '../../componentes/useAdiantarDiscos'
import { SituacaoComNota } from '../../componentes/SituacaoComNota'
import { useJornada } from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { NOMES_DAS_SITUACOES, textoDaNota } from '../../dominio/registro'
import { enderecoDaAba } from './abas'
import { FichaDoArtista } from './FichaDoArtista'
import { JornadaNaVisaoGeral } from './Jornada'
import { useDiscografia } from './useDiscografia'

interface Props {
  mbid: string
  /** O nome chega antes do resto (decisão 0055). */
  nome?: string
  artista?: ArtistaMB
  /** No lugar da Ficha, quando o MusicBrainz não a respondeu. */
  aviso?: ReactNode
}

/**
 * Visão geral (decisão 0017): à esquerda, o convite para começar a jornada,
 * que em andamento já está na faixa (decisão 0053), e os discos de estúdio
 * originais em grade de capas; à direita, a Ficha e os links. Até 1180px, a
 * Ficha desce.
 */
export function VisaoGeral({ mbid, nome, artista, aviso }: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-12 max-[1180px]:grid-cols-1">
      <div className="flex min-w-0 flex-col gap-12">
        <JornadaNaVisaoGeral mbid={mbid} nome={nome} />
        <DiscosDeEstudio mbid={mbid} nome={nome} />
      </div>
      {artista ? (
        <FichaDoArtista artista={artista} />
      ) : (
        aviso || <EsqueletoDaFicha />
      )}
    </div>
  )
}

/** Do tamanho da Ficha, para ela não empurrar nada ao chegar. */
function EsqueletoDaFicha() {
  return (
    <div aria-hidden="true" className="grid gap-5 rounded-md bg-superficie p-6">
      <Esqueleto className="h-5 w-20" />
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="flex justify-between gap-6">
          <Esqueleto className="h-4 w-20" />
          <Esqueleto className="h-4 w-28" />
        </span>
      ))}
    </div>
  )
}

const GRADE =
  'grid grid-cols-6 gap-5 max-[1180px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] max-[760px]:grid-cols-2 max-[760px]:gap-4'

function DiscosDeEstudio({ mbid, nome }: { mbid: string; nome?: string }) {
  const consulta = useDiscografia(mbid)
  const estudio = consulta.data?.discos.filter((d) => d.tipo === 'estudio')
  const doUsuario = useRegistroDosDiscos(estudio?.map((d) => d.id) ?? [])
  const proximo = useJornada(mbid)?.proximo
  const daVez = proximo?.id
  // O próximo da jornada primeiro, e os outros na ordem da grade.
  useAdiantarDiscos(
    estudio && [
      ...(proximo ? [proximo] : []),
      ...estudio.filter((d) => d.id !== daVez),
    ],
  )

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
        <div className="relative">
          <ul aria-hidden="true" className={GRADE}>
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className={i > 3 ? 'max-[760px]:hidden' : ''}>
                <Esqueleto className="aspect-square rounded-[2px]" />
                <Esqueleto className="mt-3 h-4 w-3/4" />
                <Esqueleto className="mt-2 h-3.5 w-1/3" />
              </li>
            ))}
          </ul>
          <EscolhendoODisco
            texto="Carregando os discos…"
            pedido={{ tipo: 'artista', id: mbid }}
            className="absolute inset-x-0 top-0 mx-auto w-fit rounded-md bg-fundo px-6 py-5"
          />
        </div>
      ) : estudio.length === 0 ? (
        <div className="max-w-[60ch]">
          <p>
            A Discoteca não tem discos de estúdio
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
          {estudio.map((disco, i) => {
            const { situacao, nota } = doUsuario?.get(disco.id) ?? {}
            const proximo = disco.id === daVez
            return (
              <li key={disco.id}>
                <Link
                  to={`/album/${disco.id}`}
                  aria-label={[
                    disco.titulo,
                    `disco ${i + 1}`,
                    disco.ano,
                    proximo && 'próximo da jornada',
                    situacao && NOMES_DAS_SITUACOES[situacao],
                    nota !== undefined && `nota ${textoDaNota(nota)}`,
                  ]
                    .filter(
                      (parte) =>
                        parte !== null &&
                        parte !== undefined &&
                        parte !== false,
                    )
                    .join(', ')}
                  // O anel passa da capa sem mexer na grade.
                  className={`group -m-2 flex flex-col gap-1 rounded-md border-2 p-1.5 no-underline ${proximo ? 'border-sulco-atual' : 'border-transparent'}`}
                >
                  <Capa
                    titulo={disco.titulo}
                    releaseGroup={disco.id}
                    className="mb-1.5 w-full transition-opacity group-hover:opacity-85"
                  />
                  <span className="line-clamp-2 leading-tight font-semibold break-words group-hover:underline">
                    {disco.titulo}
                  </span>
                  {/* O número da carreira, o mesmo Nº da Discografia (F4). */}
                  <span className="text-sm text-tinta-suave tabular-nums">
                    {disco.ano !== null ? `${i + 1} · ${disco.ano}` : i + 1}
                  </span>
                  {proximo ? (
                    <span className="text-sm font-semibold">
                      Próximo da jornada
                    </span>
                  ) : (
                    situacao && (
                      <span className="flex flex-wrap items-center gap-x-1 text-sm">
                        <SituacaoComNota situacao={situacao} nota={nota} />
                      </span>
                    )
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
