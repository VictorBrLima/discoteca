import { useQuery } from '@tanstack/react-query'
import { Fragment, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import type { AlbumMB } from '../../api/musicbrainz'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { ComPontos } from '../../componentes/ComPontos'
import { IconeCoracao, IconeReticencias } from '../../componentes/icones'
import { MenuDeSituacao } from '../../componentes/MenuDeSituacao'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { OuvirNoSpotify } from '../../componentes/OuvirNoSpotify'
import type { EscutaAberta } from '../../componentes/RegistrarEscuta'
import { useAcoesDoDisco } from '../../componentes/useAcoesDoDisco'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import { TelaSemResposta } from '../../componentes/TelaSemResposta'
import { Voltar } from '../../componentes/Voltar'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useJornada } from '../../dados/consultasDaJornada'
import { useRetratoGuardado } from '../../dados/consultasDoNome'
import { useRegistroDosDiscos } from '../../dados/consultasDoRegistro'
import { useRegistro } from '../../dados/contextoBanco'
import { anoDe, formatarData } from '../../dominio/datas'
import { contarFaixas, type OpcaoDeEdicao } from '../../dominio/edicoes'
import { tipoDeLancamento } from '../../dominio/tipos'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { nomeDoTipo } from '../artista/nomesDosTipos'
import { EdicaoExibida } from './EdicaoExibida'
import { JornadaDoAlbum } from './JornadaDoAlbum'
import { LinkDoSpotify } from './LinkDoSpotify'
import { RegistroDoAlbum } from './RegistroDoAlbum'
import { retratoDoAlbum } from './retratoDoAlbum'

// Página do álbum (F1-9, decisão 0024): cabeçalho na faixa cobalto, com a
// capa, a edição exibida e Ouvir no Spotify; abaixo, a jornada lateral e o
// registro do usuário.
export function Album() {
  const { id = '' } = useParams()
  // A key recomeça o estado local (capa que falhou, campo aberto) quando só o
  // álbum muda, porque a rota reaproveita o componente.
  return <PaginaDoAlbum key={id} id={id} />
}

function PaginaDoAlbum({ id }: { id: string }) {
  const { musicbrainz } = useFontesDaBusca()
  const consulta = useQuery({
    queryKey: ['album', id],
    queryFn: ({ signal }) => musicbrainz.album(id, { signal }),
  })
  const album = consulta.data?.dado
  const naoExiste =
    consulta.error instanceof ErroApi && consulta.error.status === 404
  useTituloDaPagina(naoExiste ? 'Álbum não encontrado' : album?.title)
  const registro = useRegistro()
  // O diálogo de escuta abre pela situação da faixa e pelo registro abaixo.
  const [aberta, setAberta] = useState<EscutaAberta>()

  // O retrato guardado com cada registro segue o MusicBrainz de agora. Num
  // disco de vários artistas, ele pode ter vindo da página de outro deles, e
  // só abrir o disco não pode mudar em qual média a nota entra.
  useEffect(() => {
    if (album?.['artist-credit']?.length !== 1) return
    registro.atualizarRetratos([retratoDoAlbum(id, album)]).catch(() => {})
  }, [registro, id, album])

  if (naoExiste)
    return (
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <NaoEncontrado
          titulo="Álbum não encontrado"
          texto="O MusicBrainz não conhece este endereço de álbum."
        />
      </div>
    )

  if (consulta.error instanceof ErroApi)
    return (
      <AlbumSemResposta
        id={id}
        erro={consulta.error}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )

  return (
    <>
      <CabecalhoDoAlbum id={id} album={album} aoAbrirEscuta={setAberta} />
      {album && (
        <RegistroDoAlbum
          retrato={retratoDoAlbum(id, album)}
          data={album['first-release-date']}
          aberta={aberta}
          setAberta={setAberta}
        />
      )}
    </>
  )
}

/** Sem o MusicBrainz: o Voltar e o título que a Discoteca já guardou. */
function AlbumSemResposta({
  id,
  erro,
  aoTentarDeNovo,
}: {
  id: string
  erro: ErroApi
  aoTentarDeNovo: () => void
}) {
  const retrato = useRetratoGuardado(id)
  useTituloDaPagina(retrato?.titulo)
  return (
    <TelaSemResposta
      titulo={retrato?.titulo}
      detalhe={retrato?.artista}
      acima={
        retrato
          ? { para: `/artista/${retrato.artistaId}`, nome: retrato.artista }
          : undefined
      }
      erro={erro}
      aoTentarDeNovo={aoTentarDeNovo}
    />
  )
}

/** "Álbum de estúdio · lançado em 21 mai 1997 · 12 faixas". */
function resumoDoAlbum(album: AlbumMB, exibida?: OpcaoDeEdicao | null) {
  const data = album['first-release-date']
  const faixas = exibida ? contarFaixas(exibida.edicao) : null
  return [
    nomeDoTipo(tipoDeLancamento(album)),
    // Só com o ano, o número grande ao lado já diz tudo.
    data && data.length > 4 && `lançado em ${formatarData(data)}`,
    faixas !== null && (faixas === 1 ? '1 faixa' : `${faixas} faixas`),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Acima disto, o título passa ao display compacto, para caber na faixa. */
const TITULO_LONGO = 24

/** Cabeçalho em faixa do DESIGN.md: Voltar, a capa, o título e a edição. */
function CabecalhoDoAlbum({
  id,
  album,
  aoAbrirEscuta,
}: {
  id: string
  album?: AlbumMB
  aoAbrirEscuta: (escuta: EscutaAberta) => void
}) {
  const creditos = album?.['artist-credit'] ?? []
  const artista = creditos[0]?.artist
  const jornada = useJornada(artista?.id ?? '')
  const [parametros] = useSearchParams()
  const pedida = parametros.get('edicao')
  const disco = album && {
    id,
    titulo: album.title,
    data: album['first-release-date'],
  }
  const ano = anoDe(disco?.data)
  const { lido } = useEdicaoDoAlbum({ id, data: disco?.data }, pedida)
  // No celular, a edição e o link ficam atrás do "···" (decisão 0052). Já
  // vêm abertos quando importam: outra edição na tela, ou nenhum link.
  const [mostrar, setMostrar] = useState<boolean>()
  const mostrarEdicao = mostrar === true
  // Aberto uma vez, só o usuário fecha: guardar um link ou voltar à original
  // não pode tirar o campo de baixo do dedo dele.
  if (
    mostrar === undefined &&
    lido &&
    (lido.exibida !== lido.original || !lido.escolha)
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
        className={`conteudo grid grid-rows-[auto_auto_1fr] items-start gap-x-12 gap-y-5 pt-4 pb-9 ${jornada ? 'grid-cols-[300px_minmax(0,1fr)_260px]' : 'grid-cols-[300px_minmax(0,1fr)]'} max-[1180px]:grid-cols-[240px_minmax(0,1fr)] max-[760px]:grid-rows-none max-[760px]:grid-cols-[120px_minmax(0,1fr)] max-[760px]:gap-4 max-[760px]:pb-6 max-[340px]:grid-cols-[96px_minmax(0,1fr)]`}
      >
        <div className="min-w-0 max-[760px]:col-span-full max-[760px]:flex max-[760px]:items-center max-[760px]:justify-between max-[760px]:gap-3">
          <Voltar
            acima={
              album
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
              className={`relative inline-flex size-10 flex-none items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] hover:bg-superficie min-[760px]:hidden ${mostrarEdicao ? 'bg-superficie' : ''}`}
            >
              <IconeReticencias />
            </button>
          )}
        </div>
        <div className="col-start-1 row-span-2 row-start-2 max-[760px]:row-span-1">
          {album && (
            <Capa
              titulo={album.title}
              releaseGroup={id}
              rotulo={`Capa de ${album.title}`}
              grande
              className="w-full"
            />
          )}
          {!album && (
            <div className="aspect-square w-full rounded-[2px] bg-superficie" />
          )}
        </div>
        <div className="col-start-2 row-start-2 min-w-0">
          <h1
            id="album-titulo"
            tabIndex={-1}
            className={`${!album || album.title.length > TITULO_LONGO ? 'tipo-display-compacto' : 'tipo-display'} -mt-[0.03em] -ml-[0.03em] break-words outline-none ${album ? '' : 'text-tinta-suave'}`}
          >
            {album?.title ?? 'Carregando…'}
          </h1>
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
            <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-tinta-suave">
              {ano !== null && (
                <span className="tipo-numeral text-tinta max-[760px]:text-[36px]">
                  {ano}
                </span>
              )}
              <ComPontos texto={resumoDoAlbum(album, lido?.exibida)} />
            </p>
          )}
        </div>
        {album && (
          <MarcasDoAlbum
            retrato={retratoDoAlbum(id, album)}
            aoAbrirEscuta={aoAbrirEscuta}
          />
        )}
        {album && disco && (
          <EdicaoEOuvir
            disco={disco}
            retrato={retratoDoAlbum(id, album)}
            mostrarEdicao={mostrarEdicao}
          />
        )}
        {jornada && <JornadaDoAlbum jornada={jornada} albumId={id} />}
      </div>
    </section>
  )
}

/**
 * O ♥ e a situação: na linha do Voltar; no celular, embaixo do título. Vêm
 * depois dele no documento, que é a ordem do celular.
 */
function MarcasDoAlbum({
  retrato,
  aoAbrirEscuta,
}: {
  retrato: RetratoDeAlbum
  aoAbrirEscuta: (escuta: EscutaAberta) => void
}) {
  const { albumId, titulo } = retrato
  const doUsuario = useRegistroDosDiscos([albumId])?.get(albumId)
  const { favoritar, guardarSituacao } = useAcoesDoDisco()
  const ultima = doUsuario?.escutas[0]
  const favorito = doUsuario?.favorito === true
  return (
    <div className="col-start-2 row-start-1 flex h-10 items-center gap-2 max-[760px]:col-span-full max-[760px]:col-start-1 max-[760px]:row-start-auto">
      {doUsuario && (
        <>
          <button
            type="button"
            aria-pressed={favorito}
            aria-label={`Favoritar o álbum ${titulo}`}
            onClick={() => void favoritar(retrato)}
            className={`relative inline-flex size-10 flex-none items-center justify-center rounded-md border border-contorno/60 transition-colors after:absolute after:-inset-[3px] hover:border-tinta hover:bg-superficie ${favorito ? 'text-coracao' : ''}`}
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
        </>
      )}
    </div>
  )
}

/** O seletor, Ouvir no Spotify ao lado e o link colado (decisão 0024). */
function EdicaoEOuvir({
  disco,
  retrato,
  mostrarEdicao,
}: {
  disco: { id: string; titulo: string; data?: string | null }
  retrato: RetratoDeAlbum
  /** No celular; em telas maiores, a edição está sempre à mostra. */
  mostrarEdicao: boolean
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
  const exibida = lido?.exibida

  async function escolher(opcao: OpcaoDeEdicao) {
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
    <div className="col-start-2 row-start-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 max-[760px]:col-span-full max-[760px]:col-start-1 max-[760px]:row-start-auto">
      <div className="flex flex-wrap items-center gap-3">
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
        <OuvirNoSpotify
          disco={disco}
          noAlbum={{ pedida }}
          secundario={situacao === 'ouvindo' || situacao === 'ouvido'}
          className="max-[760px]:w-full"
        />
      </div>
      {exibida && (
        <div id="album-link" className={noCelular}>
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
          />
        </div>
      )}
    </div>
  )
}
