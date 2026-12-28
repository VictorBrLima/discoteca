import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { ErroApi, naoExisteNaFonte } from '../../api'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { LINK } from '../../componentes/estilos'
import { SeloAVista } from '../../componentes/seloAVista'
import { SeloDaApple } from '../../componentes/SeloDaApple'
import { NaoEncontrado } from '../../componentes/NaoEncontrado'
import { TelaSemResposta } from '../../componentes/TelaSemResposta'
import { useArtistaConhecido } from '../../componentes/useConhecido'
import { useNomeDoArtista } from '../../dados/consultasDoNome'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import type { DadosDaComunidade } from '../../dominio/completarArtista'
import { enderecoDaProva } from '../../dominio/correcoes'
import { useCaminho } from '../../componentes/caminho'
import { useTituloDaPagina } from '../../tituloDaPagina'
import { NaoEncontrada } from '../NaoEncontrada'
import { ABAS, abaDoEndereco, idDaAba, idDoPainel, type Aba } from './abas'
import { Biografia } from './Biografia'
import { CabecalhoDoArtista } from './CabecalhoDoArtista'
import { Carreira } from './Carreira'
import { ID_DO_CREDITO } from './MaisDoArtista'
import { ConviteParaCompletar } from './ConviteParaCompletar'
import { Discografia } from './Discografia'
import { Jornada } from './Jornada'
import { useDiscografia } from './useDiscografia'
import { useFotoDoArtista } from './useFotoDoArtista'
import { VisaoGeral } from './VisaoGeral'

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
  const naoExiste = naoExisteNaFonte(consulta.error)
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
        lido={lido}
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
    <p
      id={ID_DO_CREDITO}
      tabIndex={-1}
      className="mt-12 text-sm text-tinta-suave"
    >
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
    <p
      id={ID_DO_CREDITO}
      tabIndex={-1}
      className="mt-12 text-sm break-words text-tinta-suave"
    >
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
