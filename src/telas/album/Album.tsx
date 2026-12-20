import { useQuery } from '@tanstack/react-query'
import { Fragment } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import type { AlbumMB } from '../../api/musicbrainz'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Capa } from '../../componentes/Capa'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { OuvirNoSpotify } from '../../componentes/OuvirNoSpotify'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import { Voltar } from '../../componentes/Voltar'
import { useJornada } from '../../dados/consultasDaJornada'
import { useRegistro } from '../../dados/contextoBanco'
import { anoDe, formatarData } from '../../dominio/datas'
import { contarFaixas, type OpcaoDeEdicao } from '../../dominio/edicoes'
import { retratoDoDisco } from '../../dominio/registro'
import { tipoDeLancamento } from '../../dominio/tipos'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { nomeDoTipo } from '../artista/nomesDosTipos'
import { EdicaoExibida } from './EdicaoExibida'
import { JornadaDoAlbum } from './JornadaDoAlbum'
import { LinkDoSpotify } from './LinkDoSpotify'

// Página do álbum (F1-9, decisão 0024): cabeçalho na faixa cobalto, com a
// capa, a edição exibida e Ouvir no Spotify.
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
      <div className="conteudo pt-12 max-[760px]:pt-8">
        <AvisoErro
          erro={consulta.error}
          temDado={false}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      </div>
    )

  return <CabecalhoDoAlbum id={id} album={album} />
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

/** Cabeçalho em faixa do DESIGN.md: Voltar, a capa, o título e a edição. */
function CabecalhoDoAlbum({ id, album }: { id: string; album?: AlbumMB }) {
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

  return (
    <section
      aria-labelledby="album-titulo"
      aria-busy={!album}
      className="faixa"
    >
      <div
        className={`conteudo grid items-start gap-x-12 gap-y-5 pt-4 pb-9 ${jornada ? 'grid-cols-[240px_minmax(0,1fr)_260px]' : 'grid-cols-[240px_minmax(0,1fr)]'} max-[1180px]:grid-cols-[200px_minmax(0,1fr)] max-[760px]:grid-cols-[96px_minmax(0,1fr)] max-[760px]:gap-4 max-[760px]:pb-6 max-[340px]:grid-cols-[80px_minmax(0,1fr)]`}
      >
        <div className="col-span-full">
          <Voltar
            acima={
              artista && { para: `/artista/${artista.id}`, nome: artista.name }
            }
          />
        </div>
        <div className="row-span-2 max-[760px]:row-span-1">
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
        <div className="min-w-0">
          <h1
            id="album-titulo"
            tabIndex={-1}
            className={`tipo-display break-words outline-none ${album ? '' : 'text-tinta-suave'}`}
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
                    className="underline decoration-contorno/60 decoration-1 hover:decoration-destaque"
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
              <span>{resumoDoAlbum(album, lido?.exibida)}</span>
            </p>
          )}
        </div>
        {disco && (
          <EdicaoEOuvir
            disco={disco}
            artista={creditos
              .map((c) => c.name + (c.joinphrase ?? ''))
              .join('')}
            artistaId={artista?.id ?? ''}
          />
        )}
        {jornada && <JornadaDoAlbum jornada={jornada} albumId={id} />}
      </div>
    </section>
  )
}

/** O seletor, Ouvir no Spotify ao lado e o link colado (decisão 0024). */
function EdicaoEOuvir({
  disco,
  artista,
  artistaId,
}: {
  disco: { id: string; titulo: string; data?: string | null }
  artista: string
  artistaId: string
}) {
  const [parametros, mudarParametros] = useSearchParams()
  const pedida = parametros.get('edicao')
  const { consulta, lido } = useEdicaoDoAlbum(disco, pedida)
  const registro = useRegistro()
  const avisar = useAvisar()
  const exibida = lido?.exibida

  async function escolher(opcao: OpcaoDeEdicao) {
    try {
      await registro.preferirEdicao(
        retratoDoDisco(disco, artista, artistaId),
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
    <div className="col-start-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 max-[760px]:col-span-full max-[760px]:col-start-1">
      <div className="flex flex-wrap items-center gap-3">
        {!consulta.error && (
          <EdicaoExibida
            seletor={lido?.seletor}
            original={lido?.original}
            exibida={exibida}
            aoEscolher={(opcao) => void escolher(opcao)}
          />
        )}
        <OuvirNoSpotify
          disco={disco}
          noAlbum={{ pedida }}
          className="max-[760px]:w-full"
        />
      </div>
      {exibida && (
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
      )}
    </div>
  )
}
