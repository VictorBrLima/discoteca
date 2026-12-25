import { useQuery } from '@tanstack/react-query'
import { useEffect, useId } from 'react'
import { useParams } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { FotoComoLP } from '../../componentes/FotoComoLP'
import { IconeMais, IconeVisto } from '../../componentes/icones'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import { metaDoArtista } from '../../componentes/metaDoArtista'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { Voltar } from '../../componentes/Voltar'
import { useJornada } from '../../dados/consultasDaJornada'
import { useRegistroDoArtista } from '../../dados/consultasDoRegistro'
import { useSegue } from '../../dados/consultasDosSeguidos'
import { useRegistro } from '../../dados/contextoBanco'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { NaoEncontrada } from '../NaoEncontrada'
import { ABAS, abaDoEndereco, idDaAba, idDoPainel, type Aba } from './abas'
import { AbasDoArtista } from './AbasDoArtista'
import { Biografia } from './Biografia'
import { Carreira } from './Carreira'
import { Discografia } from './Discografia'
import { Jornada } from './Jornada'
import { resumoDosDiscos } from './resumoDosDiscos'
import { SuaJornada } from './SuaJornada'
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
            {id === aba && id === 'jornada' && (
              <Jornada mbid={mbid} nome={artista?.name} />
            )}
            {id === aba && id === 'carreira' && (
              <Carreira mbid={mbid} artista={artista} />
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
  const discos = useDiscografia(mbid).data?.discos
  const estudio = discos?.filter((d) => d.tipo === 'estudio')
  const jornada = useJornada(mbid)
  const registro = useRegistro()
  const nome = artista?.name

  // A jornada segue a discografia de agora, em qualquer aba (decisão 0021).
  useEffect(() => {
    if (!discos || nome === undefined) return
    registro.atualizarDiscosDaJornada(mbid, nome, discos).catch(() => {})
  }, [registro, mbid, nome, discos])

  return (
    <section
      aria-labelledby="artista-titulo"
      aria-busy={!artista}
      className={
        jornada && jornada.proximo === null ? 'faixa-completa' : 'faixa'
      }
    >
      <div
        className={`conteudo grid items-center gap-x-12 gap-y-4 pt-4 ${jornada ? 'grid-cols-[200px_minmax(0,1fr)_260px]' : 'grid-cols-[200px_minmax(0,1fr)]'} max-[1180px]:grid-cols-[160px_minmax(0,1fr)] max-[760px]:grid-cols-[96px_minmax(0,1fr)] max-[760px]:items-start max-[760px]:gap-4 max-[760px]:pt-4 max-[340px]:grid-cols-[80px_minmax(0,1fr)]`}
      >
        <div className="col-span-full">
          <Voltar />
        </div>
        {/* No computador, o LP acompanha o texto e o registro; no celular, o
            registro desce para uma linha de largura total. */}
        <div className="row-span-2 max-[760px]:row-span-1">
          <FotoComoLP
            nome={artista?.name ?? ''}
            foto={foto}
            largura={LARGURA_DO_LP}
          />
        </div>
        <div className="min-w-0 self-end max-[760px]:self-start">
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
        {artista && <SeuRegistro mbid={mbid} nome={artista.name} />}
        {jornada && (
          <SuaJornada
            mbid={mbid}
            jornada={jornada}
            comSpotify={aba !== 'jornada'}
          />
        )}
        <div className="col-span-full mt-1">
          <AbasDoArtista mbid={mbid} atual={aba} />
        </div>
      </div>
    </section>
  )
}

/** A média é sempre com uma casa, como no mockup: "4,0". */
const textoDaMedia = (media: number) =>
  media.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

function discosComNota(n: number): string {
  if (n === 0) return 'Nenhum disco com nota'
  return n === 1 ? '1 disco com nota' : `${n} discos com nota`
}

/**
 * Sua média (história 16) e o Quero ouvir do artista (história 72), no
 * cabeçalho: a média de Sua nota nos discos dele, sem crítica nem público
 * até as fases que os trazem.
 */
function SeuRegistro({ mbid, nome }: { mbid: string; nome: string }) {
  const doUsuario = useRegistroDoArtista(mbid)
  const registro = useRegistro()
  const avisar = useAvisar()
  const idDaMedia = useId()
  const segue = useSegue(mbid)
  if (!doUsuario || segue === undefined) return null
  const { media, queroOuvir } = doUsuario

  function alternar() {
    registro
      .alternarArtistaQueroOuvir(mbid, nome)
      .catch(() => avisar({ texto: 'Não deu para guardar. Tente de novo.' }))
  }

  function seguir() {
    registro
      .alternarSeguir(mbid, nome)
      .then(({ seguindo, desfazer }) =>
        avisar({
          texto: seguindo
            ? `Você segue ${nome}: os lançamentos aparecem nas Novidades.`
            : `Você deixou de seguir ${nome}.`,
          desfazer,
          muda: [`seguir:${mbid}`],
        }),
      )
      .catch(() => avisar({ texto: 'Não deu para guardar. Tente de novo.' }))
  }

  return (
    <div className="col-start-2 mt-1 flex flex-wrap items-stretch gap-3 self-start max-[760px]:col-span-full max-[760px]:col-start-1 max-[760px]:mt-0">
      <div
        role="group"
        aria-labelledby={idDaMedia}
        className="flex min-w-32 flex-col rounded-md border border-contorno/45 px-5 py-2.5 max-[760px]:px-3 max-[760px]:py-2"
      >
        <span id={idDaMedia} className="text-[13px] text-tinta-suave">
          Sua média
        </span>
        <span className="tipo-numeral max-[760px]:text-[36px]">
          {media === null ? (
            <span aria-hidden="true">–</span>
          ) : (
            textoDaMedia(media)
          )}
        </span>
        <span className="text-xs text-tinta-suave">
          {discosComNota(doUsuario.discosComNota)}
        </span>
      </div>
      <div className="flex flex-col items-start justify-center gap-2">
        <button
          type="button"
          aria-pressed={segue}
          onClick={seguir}
          className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 font-semibold transition-colors max-[760px]:px-3 ${
            segue
              ? 'border-tinta bg-tinta text-[var(--faixa-fundo)]'
              : 'border-contorno text-tinta hover:bg-superficie'
          }`}
        >
          {segue ? (
            <IconeVisto className="size-[18px]" />
          ) : (
            <IconeMais className="size-[18px]" />
          )}
          <span>Seguir</span>
        </button>
        <button
          type="button"
          aria-pressed={queroOuvir}
          // Põe o artista na fileira Quero conhecer do Início. "Conhecer", para não confundir com a
          // situação dos discos; no celular, só o nome acessível diz "este artista".
          aria-label="Quero conhecer este artista"
          onClick={alternar}
          className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 font-semibold transition-colors max-[760px]:px-3 ${
            queroOuvir
              ? 'border-tinta bg-tinta text-[var(--faixa-fundo)]'
              : 'border-contorno text-tinta hover:bg-superficie'
          }`}
        >
          {queroOuvir ? (
            <IconeVisto className="size-[18px]" />
          ) : (
            <MarcaDaSituacao situacao="quero-ouvir" />
          )}
          <span>
            Quero conhecer
            <span className="max-[760px]:hidden"> este artista</span>
          </span>
        </button>
      </div>
    </div>
  )
}
