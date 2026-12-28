import { useQuery } from '@tanstack/react-query'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ErroApi, naoExisteNaFonte } from '../../api'
import type { AlbumMB } from '../../api/musicbrainz'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { ComPontos } from '../../componentes/ComPontos'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { Esqueleto } from '../../componentes/Esqueleto'
import {
  IconeCompartilhar,
  IconeCoracao,
  IconeReticencias,
} from '../../componentes/icones'
import { MenuDeAcoes } from '../../componentes/MenuDeAcoes'
import { MenuDeListasDoDisco } from '../../componentes/MenuDeListas'
import { MenuDeSituacao } from '../../componentes/MenuDeSituacao'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import type { EscutaAberta } from '../../componentes/RegistrarEscuta'
import { useEscutaAoEntrar } from '../../componentes/useEscutaAoEntrar'
import {
  CAPA_LARGA,
  SANGRA,
  SOME_NO_PE,
  TITULO_LONGO,
} from '../../componentes/pontaAPonta'
import { SeloAVista } from '../../componentes/seloAVista'
import { SeloDaApple } from '../../componentes/SeloDaApple'
import { useAcoesDoDisco } from '../../componentes/useAcoesDoDisco'
import {
  consultaDoAlbum,
  useAlbumConhecido,
} from '../../componentes/useConhecido'
import { Escutar } from '../../componentes/Escutar'
import { useCelular } from '../../componentes/useCelular'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import { useOndeOuvir } from '../../componentes/useOndeOuvir'
import { TelaSemResposta } from '../../componentes/TelaSemResposta'
import { Voltar } from '../../componentes/Voltar'
import type { RetratoDeAlbum } from '../../dados/banco'
import {
  useJornadaDoDisco,
  type JornadaLida,
} from '../../dados/consultasDaJornada'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useCorrecoesDoDisco } from '../../conta/useCorrecoes'
import { comDataDaComunidade } from '../../dominio/completarArtista'
import { useAoEntrar } from '../../conta/useAoEntrar'
import { useExigirConta, useVisitante } from '../../conta/useVisitante'
import { useRegistro } from '../../dados/contextoBanco'
import { anoDe, formatarData } from '../../dominio/datas'
import { contarFaixas, type OpcaoDeEdicao } from '../../dominio/edicoes'
import { ehDaLoja, enderecoNaLoja, numeroNaLoja } from '../../dominio/loja'
import { tipoDeLancamento } from '../../dominio/tipos'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { nomeDoTipo } from '../artista/nomesDosTipos'
import { CompartilharDisco } from './CompartilharDisco'
import { DiscoQueEntrou } from './DiscoQueEntrou'
import { EdicaoExibida } from './EdicaoExibida'
import { JornadaDoAlbum } from './JornadaDoAlbum'
import { ID_DO_BOTAO_DO_LINK, LinkDoSpotify } from './LinkDoSpotify'
import { RegistroDoAlbum } from './RegistroDoAlbum'
import { retratoDoAlbum } from './retratoDoAlbum'

// Página do álbum (F1-9, decisão 0024): cabeçalho na faixa cobalto, com a
// capa, a edição exibida e o Escutar; abaixo, a jornada lateral e o
// registro do usuário.
export function Album() {
  const { id = '' } = useParams()
  // A key recomeça o estado local (capa que falhou, campo aberto) quando só o
  // álbum muda, porque a rota reaproveita o componente.
  return <PaginaDoAlbum key={id} id={id} />
}

function PaginaDoAlbum({ id }: { id: string }) {
  const { musicbrainz } = useFontesDaBusca()
  // O que a Discoteca já sabe abre a página na hora (decisão 0055), e o disco
  // do MusicBrainz só completa: as edições e as faixas passam na frente dele.
  const conhecido = useAlbumConhecido(id)
  const pronto = conhecido !== undefined
  const consulta = useQuery({
    ...consultaDoAlbum(musicbrainz, id, conhecido ? 'baixa' : 'alta'),
    enabled: pronto,
  })
  const lido = consulta.data?.dado
  const daFonte = lido ?? conhecido ?? undefined
  // Num disco da loja, a data que a comunidade confirmou (decisão 0088).
  const { data } = useCorrecoesDoDisco(id)
  const album = daFonte && comDataDaComunidade(daFonte, data)
  const naoExiste = naoExisteNaFonte(consulta.error)
  useTituloDaPagina(naoExiste ? 'Álbum não encontrado' : album?.title)
  const jornada = useJornadaDoDisco(
    id,
    album && (album['artist-credit'] ?? []).map((c) => c.artist.id),
  )
  const daApple = ehDaLoja(id)
  // Num disco da Apple, vale o artista de quem o guardou: o do endereço aberto
  // direto foi achado só pelo nome (decisão 0080).
  const autor = (conhecido ?? album)?.['artist-credit']?.[0]?.artist
  const registro = useRegistro()
  // O diálogo de escuta abre pela situação da faixa e pelo registro abaixo.
  const [aberta, setAberta] = useState<EscutaAberta>()
  useEscutaAoEntrar(setAberta)

  // O retrato guardado com cada registro segue o MusicBrainz de agora. Num
  // disco de vários artistas, ele pode ter vindo da página de outro deles, e
  // só abrir o disco não pode mudar em qual média a nota entra.
  useEffect(() => {
    if (daApple || lido?.['artist-credit']?.length !== 1) return
    registro.atualizarRetratos([retratoDoAlbum(id, lido)]).catch(() => {})
  }, [registro, id, lido, daApple])

  if (naoExiste)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrado
          titulo="Álbum não encontrado"
          texto="A Discoteca não tem um álbum neste endereço."
        />
      </div>
    )

  // Com o disco já na tela, a falha fica com as faixas, que dizem o que houve
  // e tentam de novo; trocar a página perderia uma resenha pela metade.
  if (consulta.error instanceof ErroApi && !album)
    return (
      <TelaSemResposta
        erro={consulta.error}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )

  return (
    <>
      {daApple && autor && album?.['primary-type'] && (
        <DiscoQueEntrou
          id={id}
          titulo={album.title}
          single={album['primary-type'] === 'Single'}
          artista={autor}
        />
      )}
      <CabecalhoDoAlbum
        id={id}
        album={album}
        jornada={jornada}
        pronto={pronto}
        aoAbrirEscuta={setAberta}
      />
      {!album && <EsqueletoDoRegistro id={id} />}
      {album && (
        <RegistroDoAlbum
          retrato={retratoDoAlbum(id, album)}
          data={album['first-release-date']}
          jornada={jornada}
          aberta={aberta}
          setAberta={setAberta}
        />
      )}
    </>
  )
}

/** Sua escuta e as faixas, enquanto nem o título se sabe. */
function EsqueletoDoRegistro({ id }: { id: string }) {
  return (
    <div className="conteudo grid grid-cols-[minmax(0,1fr)_minmax(320px,400px)] gap-x-10 gap-y-12 pt-8 max-[1180px]:grid-cols-[minmax(0,1fr)] max-[760px]:pt-6">
      <div aria-hidden="true" className="grid content-start gap-4">
        <Esqueleto className="mb-4 h-5 w-48" />
        <Esqueleto className="h-5 w-24" />
        <Esqueleto className="h-9 w-60" />
        <Esqueleto className="h-3.5 w-4/5 max-w-[26rem]" />
        <Esqueleto className="h-11 w-44" />
      </div>
      <EscolhendoODisco
        texto="Carregando o disco…"
        pedido={{ tipo: 'album', id }}
        className="content-start pt-6"
      />
    </div>
  )
}

/** O tipo e quantas faixas; false no que não se sabe. */
function tipoEFaixas(album: AlbumMB, exibida?: OpcaoDeEdicao | null) {
  const faixas = exibida ? contarFaixas(exibida.edicao) : null
  return {
    // Sem o MusicBrainz, nem sempre se sabe o tipo.
    tipo:
      album['primary-type'] !== undefined &&
      nomeDoTipo(tipoDeLancamento(album)),
    faixas: faixas !== null && (faixas === 1 ? '1 faixa' : `${faixas} faixas`),
  }
}

/** "Álbum de estúdio · lançado em 21 mai 1997 · 12 faixas". */
function resumoDoAlbum(album: AlbumMB, exibida?: OpcaoDeEdicao | null) {
  const data = album['first-release-date']
  const { tipo, faixas } = tipoEFaixas(album, exibida)
  return [
    tipo,
    // Só com o ano, o número grande ao lado já diz tudo.
    data && data.length > 4 && `lançado em ${formatarData(data)}`,
    faixas,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** No celular, tudo numa linha só: "21 mai 1997 · Álbum de estúdio · 12 faixas". */
function LinhaDoCelular({
  album,
  exibida,
}: {
  album: AlbumMB
  exibida?: OpcaoDeEdicao | null
}) {
  const data = album['first-release-date']
  const { tipo, faixas } = tipoEFaixas(album, exibida)
  const resto = [tipo, faixas].filter(Boolean).join(' · ')
  return (
    <p className="mt-2 text-[15px] text-tinta-suave max-[340px]:text-sm min-[760px]:hidden">
      {data && (
        <strong className="font-semibold text-tinta">
          {formatarData(data)}
        </strong>
      )}
      {data && resto && ' · '}
      {resto}
    </p>
  )
}

/** No celular, por cima da margem do conteúdo, e some na cor da faixa. */
const FAIXA_DA_CAPA = `max-[760px]:row-start-1 ${SANGRA} ${SOME_NO_PE}`

const ID_DO_MENU = 'album-menu'

/**
 * O campo de colar o link do Spotify. No celular ele mora no painel do "···";
 * no computador, um menu o abre (decisão 0096), e a linha dele só fica à vista
 * quando importa: um link colado pela pessoa, ou nenhum lugar para escutar.
 */
function useCampoDoLink(edicao: string | undefined, importa: boolean) {
  const celular = useCelular()
  const exigirConta = useExigirConta()
  // Preso à edição: na outra, o link é outro, e o campo fecha.
  const [abertoEm, setAbertoEm] = useState<string>()
  if (edicao && abertoEm !== undefined && abertoEm !== edicao)
    setAbertoEm(undefined)
  const aberto = edicao !== undefined && abertoEm === edicao
  // Quem volta do login chega antes das edições: o pedido espera por elas.
  const [aoChegar, setAoChegar] = useState(false)
  useAoEntrar('link', () => setAoChegar(true))
  if (aoChegar && edicao) {
    setAoChegar(false)
    setAbertoEm(edicao)
  }

  // Fechado pela pessoa, o foco volta ao botão que abriu o campo, se ele ainda
  // existe. Trocar de edição também o fecha, e o foco fica no seletor.
  const devolver = useRef(false)
  useEffect(() => {
    if (aberto || !devolver.current) return
    devolver.current = false
    document
      .getElementById(
        document.getElementById(ID_DO_BOTAO_DO_LINK)
          ? ID_DO_BOTAO_DO_LINK
          : ID_DO_MENU,
      )
      ?.focus()
  }, [aberto])

  return {
    // Quem lê a edição por conta própria pode já estar na outra.
    abertoNa: (outra: string) => aberto && outra === edicao,
    aVista: celular || aberto || importa,
    aoMudar(abrir: boolean) {
      devolver.current = !abrir
      setAbertoEm(abrir ? edicao : undefined)
    },
    abrirPeloMenu() {
      if (!exigirConta('guardar o link', { tipo: 'link' })) setAbertoEm(edicao)
    },
    aoTirar: () =>
      document
        .getElementById(celular ? ID_DO_BOTAO_DO_LINK : ID_DO_MENU)
        ?.focus(),
  }
}

/** Cabeçalho em faixa do DESIGN.md: Voltar, a capa, o título e a edição. */
function CabecalhoDoAlbum({
  id,
  album,
  jornada,
  pronto,
  aoAbrirEscuta,
}: {
  id: string
  album?: AlbumMB
  jornada: JornadaLida | null | undefined
  /** Já se leu o que a Discoteca sabe do disco. */
  pronto: boolean
  aoAbrirEscuta: (escuta: EscutaAberta) => void
}) {
  const creditos = album?.['artist-credit'] ?? []
  // A tela de cima é a do artista da jornada à vista (decisão 0056).
  const artista = jornada
    ? { id: jornada.artistaId, name: jornada.nome }
    : creditos[0]?.artist
  const [parametros] = useSearchParams()
  const pedida = parametros.get('edicao')
  const disco = album && {
    id,
    titulo: album.title,
    data: album['first-release-date'],
  }
  const ano = anoDe(disco?.data)
  const { lido, lugares, procurando } = useOndeOuvir(
    { id, data: disco?.data },
    pedida,
    pronto,
  )
  // No celular, a capa vai de ponta a ponta, com os botões por cima dela
  // (decisão 0086). A da Apple não se corta nem se cobre: fica inteira.
  const larga = !ehDaLoja(id)
  const celular = useCelular()
  const link = useCampoDoLink(
    lido?.exibida?.edicao.id,
    Boolean(lido?.colado) || (lugares.length === 0 && !procurando),
  )
  // No celular, a edição e o link ficam atrás do "···" (decisão 0052). Já
  // vêm abertos quando importam: outra edição na tela, ou nenhum link.
  const [mostrar, setMostrar] = useState<boolean>()
  const mostrarEdicao = mostrar === true
  // Aberto uma vez, só o usuário fecha: guardar um link ou voltar à original
  // não pode tirar o campo de baixo do dedo dele.
  if (
    mostrar === undefined &&
    lido &&
    (lido.exibida !== lido.original || (lugares.length === 0 && !procurando))
  )
    setMostrar(true)

  return (
    <section
      aria-labelledby="album-titulo"
      aria-busy={!album}
      // A jornada do artista completa pinta a faixa de mostarda (decisão 0041).
      className={
        jornada && jornada.proximo === null ? 'faixa-completa' : 'faixa'
      }
    >
      <div
        className={`conteudo grid grid-rows-[auto_auto_1fr] items-start gap-x-12 gap-y-5 pt-4 pb-9 ${jornada ? 'grid-cols-[300px_minmax(0,1fr)_260px]' : 'grid-cols-[300px_minmax(0,1fr)]'} max-[1180px]:grid-cols-[240px_minmax(0,1fr)] max-[760px]:grid-cols-[minmax(0,1fr)] max-[760px]:grid-rows-none max-[760px]:gap-4 max-[760px]:pb-6 ${larga ? 'max-[760px]:pt-0' : ''}`}
      >
        <div
          className={`min-w-0 max-[760px]:flex max-[760px]:items-center max-[760px]:justify-between max-[760px]:gap-3 ${larga ? 'max-[760px]:z-10 max-[760px]:col-start-1 max-[760px]:row-start-1 max-[760px]:pt-4' : ''}`}
        >
          <Voltar
            sobreACapa={larga}
            acima={
              album && jornada !== undefined
                ? artista && {
                    para: `/artista/${artista.id}`,
                    nome: artista.name,
                  }
                : null
            }
          />
          {lido && (
            <button
              type="button"
              aria-expanded={mostrarEdicao}
              aria-controls="album-edicao album-link"
              aria-label="Edição e link do Spotify"
              onClick={() => setMostrar(!mostrarEdicao)}
              className={`relative inline-flex size-10 max-[760px]:size-11 flex-none items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] max-[760px]:after:inset-0 hover:bg-superficie min-[760px]:hidden ${mostrarEdicao || larga ? 'bg-superficie' : ''} ${mostrarEdicao ? 'border-tinta' : ''}`}
            >
              <IconeReticencias />
            </button>
          )}
        </div>
        <div
          className={`col-start-1 row-span-2 row-start-2 max-[760px]:row-span-1 ${larga ? FAIXA_DA_CAPA : 'max-[760px]:mx-auto max-[760px]:w-[min(60vw,280px)]'}`}
        >
          {album && (
            // O selo da Apple está logo ao lado, em EdicaoEOuvir.
            <SeloAVista value={ehDaLoja(id)}>
              <Capa
                titulo={album.title}
                releaseGroup={id}
                rotulo={`Capa de ${album.title}`}
                grande
                larga={larga}
                className={`w-full ${larga ? CAPA_LARGA : ''}`}
              />
            </SeloAVista>
          )}
          {!album && (
            <Esqueleto
              className={`aspect-square w-full rounded-[2px] ${larga ? CAPA_LARGA : ''}`}
            />
          )}
        </div>
        <div className="col-start-2 row-start-2 min-w-0 max-[760px]:col-start-1 max-[760px]:row-start-auto max-[760px]:text-center">
          <h1
            id="album-titulo"
            tabIndex={-1}
            className={`${!album || album.title.length > TITULO_LONGO ? 'tipo-display-compacto' : 'tipo-display'} -mt-[0.03em] -ml-[0.03em] break-words outline-none ${album ? '' : 'text-tinta-suave'}`}
          >
            {album?.title ?? (
              <>
                <span className="sr-only">Carregando…</span>
                <Esqueleto className="h-[0.9em] w-4/5 max-w-[7em] max-[760px]:mx-auto" />
              </>
            )}
          </h1>
          {!album && (
            <>
              <Esqueleto className="mt-4 h-5 w-32 max-[760px]:mx-auto" />
              <Esqueleto className="mt-4 h-9 w-20 max-[760px]:hidden" />
              <Esqueleto className="mt-3 h-4 w-3/5 max-w-64 max-[760px]:mx-auto" />
            </>
          )}
          {album && (
            <p className="mt-3 tipo-titulo">
              {/* Cada artista do crédito leva à página dele. */}
              {creditos.map((credito) => (
                <Fragment key={credito.artist.id}>
                  <Link
                    to={`/artista/${credito.artist.id}`}
                    // A área de toque passa do texto: 44px de altura.
                    className="relative underline decoration-contorno/60 decoration-1 after:absolute after:inset-x-0 after:-inset-y-[11px] hover:decoration-destaque"
                  >
                    {credito.name}
                  </Link>
                  {credito.joinphrase}
                </Fragment>
              ))}
            </p>
          )}
          {album && (
            <>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-tinta-suave max-[760px]:hidden">
                {ano !== null && (
                  <span className="tipo-numeral text-tinta">{ano}</span>
                )}
                <ComPontos texto={resumoDoAlbum(album, lido?.exibida)} />
              </p>
              <LinhaDoCelular album={album} exibida={lido?.exibida} />
            </>
          )}
        </div>
        {album && (
          <MarcasDoAlbum
            retrato={retratoDoAlbum(id, album)}
            aoAbrirEscuta={aoAbrirEscuta}
          >
            {!celular && lido?.exibida && (
              <MenuDeAcoes
                naFaixa
                idDoBotao={ID_DO_MENU}
                titulo={album.title}
                acoes={[
                  {
                    nome: lido.escolha
                      ? 'Corrigir o link do Spotify'
                      : 'Colar o link do Spotify',
                    escolher: link.abrirPeloMenu,
                  },
                ]}
              />
            )}
          </MarcasDoAlbum>
        )}
        {album && disco && (
          <EdicaoEOuvir
            disco={disco}
            retrato={retratoDoAlbum(id, album)}
            mostrarEdicao={mostrarEdicao}
            link={link}
          />
        )}
        {jornada && <JornadaDoAlbum jornada={jornada} albumId={id} />}
      </div>
    </section>
  )
}

/**
 * O ♥, a situação, as listas e Compartilhar: na linha do Voltar; no celular, embaixo do título. Vêm
 * depois dele no documento, que é a ordem do celular.
 */
function MarcasDoAlbum({
  retrato,
  aoAbrirEscuta,
  children,
}: {
  retrato: RetratoDeAlbum
  aoAbrirEscuta: (escuta: EscutaAberta) => void
  /** O menu "···", no fim da linha. */
  children?: ReactNode
}) {
  const { albumId, titulo } = retrato
  const doUsuario = useRegistroDosDiscos([albumId])?.get(albumId)
  const { favoritar, guardarSituacao } = useAcoesDoDisco()
  const ultima = doUsuario?.escutas[0]
  const favorito = doUsuario?.favorito === true
  const [parametros] = useSearchParams()
  const [compartilhando, setCompartilhando] = useState(false)
  return (
    <div className="col-start-2 row-start-1 flex min-h-10 max-[760px]:min-h-11 flex-wrap items-center gap-2 max-[340px]:gap-1.5 max-[760px]:col-start-1 max-[760px]:row-start-auto max-[760px]:justify-center">
      {doUsuario && (
        <>
          <button
            type="button"
            aria-pressed={favorito}
            aria-label={`Favoritar o álbum ${titulo}`}
            onClick={() => void favoritar(retrato)}
            className={`relative inline-flex size-10 max-[760px]:size-11 flex-none items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] max-[760px]:after:inset-0 hover:border-tinta hover:bg-superficie ${favorito ? 'text-coracao' : ''}`}
          >
            <IconeCoracao marcado={favorito} />
          </button>
          <MenuDeSituacao
            naFaixa
            titulo={titulo}
            situacao={doUsuario.situacao}
            aoGuardar={(situacao) => void guardarSituacao(retrato, situacao)}
            aoRegistrar={() =>
              aoAbrirEscuta({
                modo: ultima ? 'reescuta' : 'registrar',
                retrato,
              })
            }
            aoEditarUltima={() =>
              ultima &&
              aoAbrirEscuta({ modo: 'editar', retrato, escuta: ultima })
            }
          />
          <MenuDeListasDoDisco retrato={retrato} />
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`Compartilhar ${titulo}`}
            title="Compartilhar"
            onClick={() => setCompartilhando(true)}
            className="relative inline-flex size-10 max-[760px]:size-11 flex-none items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] max-[760px]:after:inset-0 hover:border-tinta hover:bg-superficie"
          >
            <IconeCompartilhar />
          </button>
          {compartilhando && (
            <CompartilharDisco
              retrato={retrato}
              edicao={parametros.get('edicao')}
              nota={doUsuario.nota}
              resenha={ultima?.resenha}
              aoFechar={() => setCompartilhando(false)}
            />
          )}
          {children}
        </>
      )}
    </div>
  )
}

/** O seletor, Escutar ao lado e o link colado (decisões 0024, 0086 e 0091). */
function EdicaoEOuvir({
  disco,
  retrato,
  mostrarEdicao,
  link,
}: {
  disco: { id: string; titulo: string; data?: string | null }
  retrato: RetratoDeAlbum
  /** No celular; em telas maiores, a edição está sempre à mostra. */
  mostrarEdicao: boolean
  link: ReturnType<typeof useCampoDoLink>
}) {
  const noCelular = mostrarEdicao ? '' : 'max-[760px]:hidden'
  // Um amarelo por vez (decisão 0052): ouvindo, o de Registrar escuta;
  // depois, o do próximo disco.
  const situacao = useRegistroDosDiscos([disco.id])?.get(disco.id)?.situacao
  const [parametros, mudarParametros] = useSearchParams()
  const pedida = parametros.get('edicao')
  const { consulta, lido } = useEdicaoDoAlbum(disco, pedida)
  const registro = useRegistro()
  const avisar = useAvisar()
  const visitante = useVisitante()
  const exibida = lido?.exibida
  const naApple = numeroNaLoja('disco', disco.id)

  async function escolher(opcao: OpcaoDeEdicao) {
    // Sem conta, a escolha vai só para o endereço, que dá para mandar.
    if (visitante) {
      mudarParametros(
        (atuais) => {
          if (opcao === lido?.original) atuais.delete('edicao')
          else atuais.set('edicao', opcao.edicao.id)
          return atuais
        },
        { replace: true },
      )
      return
    }
    try {
      await registro.preferirEdicao(
        retrato,
        opcao === lido?.original ? undefined : opcao.edicao.id,
      )
    } catch {
      avisar({ texto: 'Não deu para guardar a edição. Tente de novo.' })
      return
    }
    // A edição do endereço valia só até o usuário escolher outra.
    if (pedida)
      mudarParametros(
        (atuais) => {
          atuais.delete('edicao')
          return atuais
        },
        { replace: true },
      )
  }

  return (
    <div className="col-start-2 row-start-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 max-[760px]:col-start-1 max-[760px]:row-start-auto">
      <div className="flex flex-wrap items-center gap-3 max-[760px]:[&>p]:text-center">
        {!consulta.error && (
          <div id="album-edicao" className={`contents ${noCelular}`}>
            <EdicaoExibida
              seletor={lido?.seletor}
              original={lido?.original}
              exibida={exibida}
              semLink={lido?.semLink}
              aoEscolher={(opcao) => void escolher(opcao)}
            />
          </div>
        )}
        <Escutar
          disco={disco}
          pedida={pedida}
          secundario={situacao === 'ouvindo' || situacao === 'ouvido'}
          semApple={naApple !== null}
        />
      </div>
      {exibida && link.aVista && (
        <div id="album-link" className={`min-w-0 ${noCelular}`}>
          <LinkDoSpotify
            // Outra edição, outro link: o campo aberto fecha.
            key={exibida.edicao.id}
            titulo={disco.titulo}
            edicao={{
              albumId: disco.id,
              edicaoId: exibida.edicao.id,
              equivalentes: exibida.equivalentes,
            }}
            temLink={Boolean(lido.escolha)}
            colado={Boolean(lido.colado)}
            aberto={link.abertoNa(exibida.edicao.id)}
            aoMudar={link.aoMudar}
            aoTirar={link.aoTirar}
          />
        </div>
      )}
      {naApple !== null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 max-[760px]:justify-center max-[760px]:text-center">
          <SeloDaApple
            href={enderecoNaLoja('album', naApple)}
            rotulo={`Ouvir no Apple Music: ${disco.titulo}`}
          />
          <p className="max-w-[44ch] text-sm text-tinta-suave">
            A data é a do Apple Music, e pode ser a de um relançamento.
          </p>
        </div>
      )}
    </div>
  )
}
