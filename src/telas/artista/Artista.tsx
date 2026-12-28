import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ErroApi } from '../../api'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { LINK } from '../../componentes/estilos'
import { Esqueleto } from '../../componentes/Esqueleto'
import { FotoComoLP } from '../../componentes/FotoComoLP'
import { IconeAbrir, IconeMais, IconeVisto } from '../../componentes/icones'
import { SeloAVista } from '../../componentes/seloAVista'
import { SeloDaApple } from '../../componentes/SeloDaApple'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import { metaDoArtista } from '../../componentes/metaDoArtista'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { TelaSemResposta } from '../../componentes/TelaSemResposta'
import { useArtistaConhecido } from '../../componentes/useConhecido'
import { Voltar } from '../../componentes/Voltar'
import { useJornada } from '../../dados/consultasDaJornada'
import type { ArtistaConhecido } from '../../dados/conhecidos'
import { useNomeDoArtista } from '../../dados/consultasDoNome'
import { useRegistroDoArtista } from '../../dados/consultasDoRegistro'
import { useSegue } from '../../dados/consultasDosSeguidos'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import type { DadosDaComunidade } from '../../dominio/completarArtista'
import { enderecoDaProva } from '../../dominio/correcoes'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useExigirConta } from '../../conta/useVisitante'
import { useBanco, useRegistro } from '../../dados/contextoBanco'
import { useCaminho } from '../../componentes/caminho'
import type { DiscoDaDiscografia } from '../../dominio/jornada'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { NaoEncontrada } from '../NaoEncontrada'
import { ABAS, abaDoEndereco, idDaAba, idDoPainel, type Aba } from './abas'
import { AbasDoArtista } from './AbasDoArtista'
import { Biografia } from './Biografia'
import { Carreira } from './Carreira'
import { ConviteParaCompletar } from './ConviteParaCompletar'
import { Discografia } from './Discografia'
import { Jornada } from './Jornada'
import { NotasDoArtista } from './NotasDoArtista'
import { resumoDosDiscos } from './resumoDosDiscos'
import { SuaJornada } from './SuaJornada'
import { useDiscografia } from './useDiscografia'
import { useFotoDoArtista } from './useFotoDoArtista'
import { useDiscosQueEntraram } from './useDiscosQueEntraram'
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
  // Num disco de vários artistas, decide qual jornada o acompanha (0056).
  const { ultimoArtista } = useCaminho()
  useEffect(() => {
    ultimoArtista.current = mbid
  }, [ultimoArtista, mbid])
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['artista', mbid],
    queryFn: ({ signal }) => musicbrainz.artista(mbid, { signal }),
  })
  const lido = consulta.data?.dado
  // O nome que a Discoteca já sabe abre a página na hora (decisão 0055).
  const conhecido = useArtistaConhecido(mbid)
  const artista = lido ?? conhecido ?? undefined
  // A mesma consulta das abas: nenhum pedido a mais.
  const daLoja = useDiscografia(mbid).data?.daLoja
  const naoExiste =
    consulta.error instanceof ErroApi && consulta.error.status === 404
  useTituloDaPagina(naoExiste ? 'Artista não encontrado' : artista?.name)

  if (naoExiste)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrado
          titulo="Artista não encontrado"
          texto="A Discoteca não tem um artista neste endereço."
        />
      </div>
    )

  if (consulta.error instanceof ErroApi && !artista)
    return (
      <ArtistaSemResposta
        mbid={mbid}
        erro={consulta.error}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )

  // Com o nome já na tela, a falha fica no lugar do que veio a faltar.
  const aviso = consulta.error instanceof ErroApi && !lido && (
    <AvisoErro
      erro={consulta.error}
      temDado={false}
      aoTentarDeNovo={() => void consulta.refetch()}
    />
  )

  return (
    <>
      <CabecalhoDoArtista
        mbid={mbid}
        artista={artista}
        completo={!consulta.isPending}
        aba={aba}
      />
      <SeloAVista value={daLoja !== undefined && COM_DISCOS.has(aba)}>
        <div className="conteudo pt-10 max-[760px]:pt-6">
          {daLoja && COM_DISCOS.has(aba) && (
            <DiscosDaApple pagina={daLoja} nome={artista?.name} />
          )}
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
                <VisaoGeral
                  mbid={mbid}
                  nome={artista?.name}
                  artista={lido}
                  aviso={aviso}
                />
              )}
              {id === aba && id === 'discografia' && (
                <Discografia mbid={mbid} nome={artista?.name} />
              )}
              {id === aba && id === 'jornada' && (
                <Jornada mbid={mbid} nome={artista?.name} />
              )}
              {id === aba &&
                id === 'carreira' &&
                (aviso || <Carreira mbid={mbid} artista={lido} />)}
              {id === aba &&
                id === 'biografia' &&
                (aviso || <Biografia mbid={mbid} artista={lido} />)}
            </div>
          ))}
          {lido && <ConviteParaCompletar artista={lido} />}
          <CreditoDaFoto mbid={mbid} />
        </div>
      </SeloAVista>
    </>
  )
}

/** As abas que mostram a discografia do artista. */
const COM_DISCOS: ReadonlySet<Aba> = new Set([
  'visao-geral',
  'discografia',
  'jornada',
])

/** De onde vieram os discos, com o selo que as capas pedem (decisão 0080). */
function DiscosDaApple({ pagina, nome }: { pagina: string; nome?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-linha pb-4">
      <SeloDaApple
        href={pagina}
        rotulo={`Ouvir no Apple Music${nome ? `: ${nome}` : ''}`}
      />
      <p className="max-w-[60ch] text-sm text-tinta-suave">
        Estes discos e capas são do Apple Music, reunidos pelo nome do artista.
        As datas podem ser as de um relançamento.
      </p>
    </div>
  )
}

/** A licença das fotos pede o autor: o link leva à página que o diz. */
function CreditoDaFoto({ mbid }: { mbid: string }) {
  const { daFonte: arquivo, foto } = useFotoDoArtista(mbid)
  const { doArtista } = useMapaDeCorrecoes()
  if (!foto) return null
  if (!arquivo) return <CreditoDaComunidade foto={doArtista(mbid).foto} />
  return (
    <p className="mt-12 text-sm text-tinta-suave">
      Foto do artista:{' '}
      <a
        href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(arquivo.replaceAll(' ', '_'))}`}
        target="_blank"
        rel="noreferrer"
        className={`${LINK} py-[3px]`}
      >
        autor e licença no Wikimedia Commons
      </a>
    </p>
  )
}

/** A foto que alguém enviou: de quem ela é e com que licença. */
function CreditoDaComunidade({ foto }: { foto: DadosDaComunidade['foto'] }) {
  if (!foto) return null
  const licenca = foto.url && enderecoDaProva(foto.url)
  return (
    <p className="mt-12 text-sm break-words text-tinta-suave">
      Foto do artista: {foto.credito}
      {licenca && (
        <>
          ,{' '}
          <a
            href={licenca}
            target="_blank"
            rel="noreferrer nofollow ugc"
            className={`${LINK} py-[3px]`}
          >
            com licença livre
          </a>
        </>
      )}
      {foto.arroba && (
        <>
          . Enviada por{' '}
          <Link to={`/pessoa/${foto.arroba}`} className={`${LINK} py-[3px]`}>
            @{foto.arroba}
          </Link>
        </>
      )}
    </p>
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
  artista?: ArtistaConhecido
  /** O MusicBrainz já respondeu: o que falta não vem mais. */
  completo: boolean
  aba: Aba
}

/** Cabeçalho em faixa do DESIGN.md: Voltar, o LP, o nome e as abas. */
function CabecalhoDoArtista({
  mbid,
  artista,
  completo,
  aba,
}: PropsDoCabecalho) {
  const { wikidata } = useFontesDaBusca()
  const { foto, carregando: buscandoFoto } = useFotoDoArtista(mbid)
  // A do MusicBrainz vem em inglês; sem uma em português, a linha some.
  const lida = useQuery({
    queryKey: ['descricao-do-artista', mbid],
    queryFn: ({ signal }) => wikidata.descricaoDoArtista(mbid, { signal }),
    retry: false,
  })
  const descricao = lida.data?.dado
  const meta = artista ? metaDoArtista(artista.country, artista.type) : ''
  // A mesma consulta da Visão geral e da Discografia: nenhum pedido a mais.
  const discografia = useDiscografia(mbid)
  const discos = discografia.data?.discos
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

  useDiscosQueEntraram(mbid, nome, discos)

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
            carregando={!artista || buscandoFoto}
          />
        </div>
        <div className="min-w-0">
          <h1
            id="artista-titulo"
            tabIndex={-1}
            className={`${artista ? 'tipo-display' : 'tipo-display-compacto'} -mt-[0.03em] -ml-[0.03em] break-words outline-none ${curta ? 'max-[760px]:m-0 max-[760px]:text-[2.1rem]' : ''} ${artista ? '' : 'text-tinta-suave'}`}
          >
            {artista?.name ?? (
              <>
                <span className="sr-only">Carregando…</span>
                <Esqueleto className="h-[0.9em] w-4/5 max-w-[5em]" />
              </>
            )}
          </h1>
          {lida.isPending && (
            <Esqueleto className={`mt-4 h-5 w-4/5 max-w-60 ${some}`} />
          )}
          {descricao && (
            <p className={`mt-3 tipo-titulo text-tinta-suave ${some}`}>
              {descricao}
            </p>
          )}
          {!meta && !completo && (
            <Esqueleto className={`mt-4 h-4 w-2/5 max-w-36 ${some}`} />
          )}
          {meta && <p className={`mt-3 text-tinta-suave ${some}`}>{meta}</p>}
          {discografia.isPending && (
            <Esqueleto className={`mt-3 h-4 w-3/4 max-w-56 ${some}`} />
          )}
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
            discos={discos}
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
  discos,
  comJornada,
  className,
}: {
  mbid: string
  nome: string
  /** A discografia, quando já chegou. */
  discos: readonly DiscoDaDiscografia[] | undefined
  comJornada: boolean
  className: string
}) {
  const doUsuario = useRegistroDoArtista(mbid, discos)
  const registro = useRegistro()
  const avisar = useAvisar()
  const segue = useSegue(mbid)
  const exigirConta = useExigirConta()
  const banco = useBanco()
  // Alternar tiraria a marca de quem já a tinha na conta.
  useAoEntrar('conhecer', () => {
    void banco.artistasQueroOuvir.get(mbid).then((ja) => ja || alternar())
  })
  useAoEntrar('seguir', () => {
    void banco.seguidos.get(mbid).then((ja) => ja || seguir())
  })
  // Quem está na jornada já conhece o artista (decisão 0053). Se já estava
  // marcado, o botão fica até sair da página: dá para desmarcar e voltar atrás.
  const [estavaMarcado, setEstavaMarcado] = useState(false)
  if (doUsuario?.queroOuvir && !estavaMarcado) setEstavaMarcado(true)
  if (!doUsuario || segue === undefined) return null
  const { queroOuvir } = doUsuario
  const podeQuerer = estavaMarcado || !comJornada

  function alternar() {
    if (exigirConta('guardar quem você quer conhecer', { tipo: 'conhecer' }))
      return
    registro
      .alternarArtistaQueroOuvir(mbid, nome)
      .catch(() => avisar({ texto: 'Não deu para guardar. Tente de novo.' }))
  }

  function seguir() {
    if (exigirConta(`seguir ${nome}`, { tipo: 'seguir' })) return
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
