import { useQuery } from '@tanstack/react-query'
import { Navigate, useParams } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { FotoComoLP } from '../../componentes/FotoComoLP'
import { metaDoArtista } from '../../componentes/metaDoArtista'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { NaoEncontrada } from '../NaoEncontrada'
import {
  ABAS,
  abaDoEndereco,
  enderecoDaAba,
  idDaAba,
  idDoPainel,
  type Aba,
} from './abas'
import { AbasDoArtista } from './AbasDoArtista'
import { Biografia } from './Biografia'
import { Discografia } from './Discografia'
import { resumoDosDiscos } from './resumoDosDiscos'
import { useDiscografia } from './useDiscografia'
import { VisaoGeral } from './VisaoGeral'

/** Maior tamanho do LP no cabeçalho (DESIGN.md, Cabeçalho em faixa). */
const LARGURA_DO_LP = 200

// Página do artista (F1-6, decisão 0017): cabeçalho na faixa cobalto, com
// Voltar, o LP, o nome e as abas; abaixo, o painel da aba aberta.
export function Artista() {
  const { mbid = '', aba: segmento } = useParams()
  const aba = abaDoEndereco(segmento)

  if (aba === undefined)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrada />
      </div>
    )
  if (aba === 'futura')
    return <Navigate to={enderecoDaAba(mbid, 'visao-geral')} replace />

  // A key recomeça o estado local (foto que falhou, chips marcados) quando só
  // o artista muda, porque a rota reaproveita o componente.
  return <PaginaDoArtista key={mbid} mbid={mbid} aba={aba} />
}

function PaginaDoArtista({ mbid, aba }: { mbid: string; aba: Aba }) {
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
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrado
          titulo="Artista não encontrado"
          texto="O MusicBrainz não conhece este endereço de artista."
        />
      </div>
    )

  if (consulta.error instanceof ErroApi)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <AvisoErro
          erro={consulta.error}
          temDado={false}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      </div>
    )

  return (
    <>
      <CabecalhoDoArtista mbid={mbid} artista={artista} aba={aba} />
      <div className="conteudo pt-10 max-[760px]:pt-6">
        {ABAS.map(({ id }) => (
          <div
            key={id}
            role="tabpanel"
            id={idDoPainel(id)}
            aria-labelledby={idDaAba(id)}
            hidden={id !== aba}
            tabIndex={0}
            className="outline-offset-4"
          >
            {id === aba && id === 'visao-geral' && (
              <VisaoGeral mbid={mbid} artista={artista} />
            )}
            {id === aba && id === 'discografia' && (
              <Discografia mbid={mbid} nome={artista?.name} />
            )}
            {id === aba && id === 'biografia' && (
              <Biografia mbid={mbid} artista={artista} />
            )}
          </div>
        ))}
      </div>
    </>
  )
}

interface PropsDoCabecalho {
  mbid: string
  artista?: ArtistaMB
  aba: Aba
}

/** Cabeçalho em faixa do DESIGN.md: Voltar, o LP, o nome e as abas. */
function CabecalhoDoArtista({ mbid, artista, aba }: PropsDoCabecalho) {
  const { wikidata } = useFontesDaBusca()
  const fotos = useQuery({
    queryKey: ['foto-do-artista', mbid],
    queryFn: ({ signal }) => wikidata.fotosDosArtistas([mbid], { signal }),
    // Sem foto, o LP mostra as iniciais: a falha não vira aviso.
    retry: false,
  })
  const foto = fotos.data?.dado.get(mbid)
  const meta = artista ? metaDoArtista(artista.country, artista.type) : ''
  // A mesma consulta da Visão geral e da Discografia: nenhum pedido a mais.
  const estudio = useDiscografia(mbid).data?.discos.filter(
    (d) => d.tipo === 'estudio',
  )

  return (
    <section
      aria-labelledby="artista-titulo"
      aria-busy={!artista}
      className="faixa"
    >
      <div className="conteudo grid grid-cols-[200px_minmax(0,1fr)] items-center gap-x-12 gap-y-4 pt-4 max-[1180px]:grid-cols-[160px_minmax(0,1fr)] max-[760px]:grid-cols-[96px_minmax(0,1fr)] max-[760px]:items-start max-[760px]:gap-4 max-[760px]:pt-4">
        <div className="col-span-full">
          <Voltar />
        </div>
        <FotoComoLP
          nome={artista?.name ?? ''}
          foto={foto}
          largura={LARGURA_DO_LP}
        />
        <div className="min-w-0">
          <h1
            id="artista-titulo"
            tabIndex={-1}
            className={`tipo-display break-words outline-none ${artista ? '' : 'text-tinta-suave'}`}
          >
            {artista?.name ?? 'Carregando…'}
          </h1>
          {artista?.disambiguation && (
            <p className="mt-3 tipo-titulo text-tinta-suave">
              {artista.disambiguation}
            </p>
          )}
          {meta && <p className="mt-3 text-tinta-suave">{meta}</p>}
          {estudio && estudio.length > 0 && (
            <p className="mt-1 text-tinta-suave">{resumoDosDiscos(estudio)}</p>
          )}
        </div>
        <div className="col-span-full mt-1">
          <AbasDoArtista mbid={mbid} atual={aba} />
        </div>
      </div>
    </section>
  )
}
