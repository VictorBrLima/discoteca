import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { ErroApi } from '../../api'
import type { ArtistaMB } from '../../api/musicbrainz'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { FotoComoLP } from '../../componentes/FotoComoLP'
import { IconeAbrir, IconeMais, IconeVisto } from '../../componentes/icones'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import { metaDoArtista } from '../../componentes/metaDoArtista'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { TelaSemResposta } from '../../componentes/TelaSemResposta'
import { Voltar } from '../../componentes/Voltar'
import { useJornada } from '../../dados/consultasDaJornada'
import { useNomeDoArtista } from '../../dados/consultasDoNome'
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
import { NotasDoArtista } from './NotasDoArtista'
import { resumoDosDiscos } from './resumoDosDiscos'
import { SuaJornada } from './SuaJornada'
import { useDiscografia } from './useDiscografia'
import { VisaoGeral } from './VisaoGeral'

/** Maior tamanho do LP no cabeçalho (DESIGN.md, Cabeçalho em faixa). */
const LARGURA_DO_LP = 356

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
      <ArtistaSemResposta
        mbid={mbid}
        erro={consulta.error}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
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

/** Sem o MusicBrainz: o Voltar e o nome que a Discoteca já guardou. */
function ArtistaSemResposta({
  mbid,
  erro,
  aoTentarDeNovo,
}: {
  mbid: string
  erro: ErroApi
  aoTentarDeNovo: () => void
}) {
  const nome = useNomeDoArtista(mbid)
  useTituloDaPagina(nome ?? undefined)
  return (
    <TelaSemResposta
      titulo={nome}
      erro={erro}
      aoTentarDeNovo={aoTentarDeNovo}
    />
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
  // A do MusicBrainz vem em inglês; sem uma em português, a linha some.
  const descricao = useQuery({
    queryKey: ['descricao-do-artista', mbid],
    queryFn: ({ signal }) => wikidata.descricaoDoArtista(mbid, { signal }),
    retry: false,
  }).data?.dado
  const meta = artista ? metaDoArtista(artista.country, artista.type) : ''
  // A mesma consulta da Visão geral e da Discografia: nenhum pedido a mais.
  const discos = useDiscografia(mbid).data?.discos
  const estudio = discos?.filter((d) => d.tipo === 'estudio')
  const jornada = useJornada(mbid)
  const registro = useRegistro()
  const nome = artista?.name
  // No celular, só a Visão geral tem a faixa inteira (decisão 0052).
  // As outras a têm curta, com um botão que a abre; aberta, segue assim de uma
  // aba para outra.
  const [estendida, setEstendida] = useState(false)
  const podeEncolher = aba !== 'visao-geral'
  const curta = podeEncolher && !estendida
  const some = curta ? 'max-[760px]:hidden' : ''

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
        className={`relative conteudo grid items-start gap-x-12 gap-y-4 pt-4 ${jornada ? 'min-[1181px]:grid-rows-[auto_auto_auto_1fr] grid-cols-[336px_minmax(0,1fr)_260px] max-[1340px]:grid-cols-[326px_minmax(0,1fr)_240px] max-[1340px]:gap-x-8 max-[1180px]:grid-cols-[336px_minmax(0,1fr)]' : 'grid-cols-[336px_minmax(0,1fr)]'} max-[1000px]:grid-cols-[320px_minmax(0,1fr)] max-[1000px]:gap-x-8 min-[760px]:max-[880px]:has-[[data-duas-linhas]]:grid-cols-[356px_minmax(0,1fr)] ${curta ? 'max-[760px]:grid-cols-[40px_48px_minmax(0,1fr)_40px] max-[760px]:items-center max-[760px]:gap-x-3 max-[760px]:gap-y-1 max-[340px]:grid-cols-[40px_minmax(0,1fr)_40px]' : 'max-[760px]:gap-x-5 max-[760px]:grid-cols-[298px_minmax(0,1fr)] min-[690px]:max-[760px]:has-[[data-duas-linhas]]:grid-cols-[324px_minmax(0,1fr)] max-[690px]:gap-x-4 max-[690px]:gap-y-5 max-[690px]:grid-cols-[clamp(120px,34vw,156px)_minmax(0,1fr)] max-[340px]:grid-cols-[80px_minmax(0,1fr)]'}`}
      >
        <div
          className={`col-span-full ${curta ? 'max-[760px]:col-span-1' : ''}`}
        >
          <Voltar soSetaNoCelular={curta} />
        </div>
        {podeEncolher && (
          // Fora da grade, no mesmo canto nas duas formas: o botão não foge do
          // dedo nem perde o foco.
          <button
            type="button"
            aria-expanded={estendida}
            aria-label="Mais informações do artista"
            onClick={() => setEstendida((e) => !e)}
            className={`absolute right-4 inline-flex size-10 items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] hover:bg-superficie min-[760px]:hidden ${curta ? 'top-5 max-[340px]:top-4' : 'top-4 bg-superficie'}`}
          >
            <IconeAbrir
              className={`size-5 transition-transform motion-reduce:transition-none ${estendida ? 'rotate-180' : ''}`}
            />
          </button>
        )}
        {/* O LP vai do topo do nome à base das notas (decisões 0049 e 0054);
            até 690px, o registro desce para uma linha própria, e ele acompanha
            só o texto. */}
        <div
          className={`row-span-2 ${curta ? 'max-[760px]:row-span-1 max-[340px]:hidden' : 'max-[690px]:row-span-1'}`}
        >
          <FotoComoLP
            nome={artista?.name ?? ''}
            foto={foto}
            largura={LARGURA_DO_LP}
          />
        </div>
        <div className="min-w-0">
          <h1
            id="artista-titulo"
            tabIndex={-1}
            className={`${artista ? 'tipo-display' : 'tipo-display-compacto'} -mt-[0.03em] -ml-[0.03em] break-words outline-none ${curta ? 'max-[760px]:m-0 max-[760px]:text-[2.1rem]' : ''} ${artista ? '' : 'text-tinta-suave'}`}
          >
            {artista?.name ?? 'Carregando…'}
          </h1>
          {descricao && (
            <p className={`mt-3 tipo-titulo text-tinta-suave ${some}`}>
              {descricao}
            </p>
          )}
          {meta && <p className={`mt-3 text-tinta-suave ${some}`}>{meta}</p>}
          {estudio && estudio.length > 0 && (
            <p className={`mt-1.5 text-tinta-suave ${some}`}>
              {resumoDosDiscos(estudio)}
            </p>
          )}
        </div>
        {artista && (
          <SeuRegistro
            mbid={mbid}
            nome={artista.name}
            comJornada={!!jornada}
            className={some}
          />
        )}
        {jornada && (
          <SuaJornada
            mbid={mbid}
            jornada={jornada}
            comSpotify={aba !== 'jornada'}
            className={some}
          />
        )}
        <div
          className={`col-span-full mt-1 ${jornada ? 'min-[1181px]:-mt-3' : ''}`}
        >
          <AbasDoArtista mbid={mbid} atual={aba} />
        </div>
      </div>
    </section>
  )
}

/**
 * As notas (história 16), Seguir (Fase 6) e o Quero conhecer do artista
 * (história 72, decisão 0043), no cabeçalho.
 */
function SeuRegistro({
  mbid,
  nome,
  comJornada,
  className,
}: {
  mbid: string
  nome: string
  comJornada: boolean
  className: string
}) {
  const doUsuario = useRegistroDoArtista(mbid)
  const registro = useRegistro()
  const avisar = useAvisar()
  const segue = useSegue(mbid)
  // Quem está na jornada já conhece o artista (decisão 0053). Se já estava
  // marcado, o botão fica até sair da página: dá para desmarcar e voltar atrás.
  const [estavaMarcado, setEstavaMarcado] = useState(false)
  if (doUsuario?.queroOuvir && !estavaMarcado) setEstavaMarcado(true)
  if (!doUsuario || segue === undefined) return null
  const { queroOuvir } = doUsuario
  const podeQuerer = estavaMarcado || !comJornada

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
    <div
      // Com as três barras e pouca largura, os botões vão para a linha de
      // baixo, e o LP cresce junto.
      data-duas-linhas={doUsuario.comparaveis.length > 0 || undefined}
      className={`col-start-2 mt-1 flex flex-wrap items-stretch gap-3 self-end max-[760px]:mt-0 max-[690px]:col-span-full max-[690px]:self-auto ${className}`}
    >
      <NotasDoArtista registro={doUsuario} />
      <div
        // Os dois botões têm a mesma largura e, juntos, a altura das notas;
        // um só fica do tamanho normal, na base delas.
        className={`flex gap-2 ${doUsuario.media === null || !podeQuerer ? 'flex-wrap self-end' : `flex-col *:flex-1 ${doUsuario.comparaveis.length > 0 ? 'max-[880px]:flex-row max-[880px]:flex-wrap max-[880px]:*:flex-none' : ''}`}`}
      >
        {/* O nome já diz o estado: sem aria-pressed, que o diria de novo. */}
        <button
          type="button"
          onClick={seguir}
          className={`${BOTAO_DA_FAIXA} ${segue ? MARCADO : DESMARCADO}`}
        >
          {segue ? (
            <IconeVisto className="size-[18px]" />
          ) : (
            <IconeMais className="size-[18px]" />
          )}
          {segue ? 'Seguindo' : 'Seguir'}
        </button>
        {podeQuerer && (
          <button
            type="button"
            aria-pressed={queroOuvir}
            // Põe o artista na fileira Quero conhecer do Início. "Conhecer",
            // para não confundir com a situação Quero ouvir dos discos.
            aria-label="Quero conhecer este artista"
            onClick={alternar}
            className={`${BOTAO_DA_FAIXA} ${queroOuvir ? MARCADO : DESMARCADO}`}
          >
            {queroOuvir ? (
              <IconeVisto className="size-[18px]" />
            ) : (
              <MarcaDaSituacao situacao="quero-ouvir" />
            )}
            Quero conhecer
          </button>
        )}
      </div>
    </div>
  )
}

const BOTAO_DA_FAIXA =
  'inline-flex min-h-11 items-center gap-2 rounded-md border px-4 font-semibold transition-colors max-[760px]:px-3'
const MARCADO = 'border-tinta bg-tinta text-[var(--faixa-fundo)]'
const DESMARCADO = 'border-contorno text-tinta hover:bg-superficie'
