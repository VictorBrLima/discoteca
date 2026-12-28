// As faixas da edição exibida, com o ♥ e o + das listas (histórias 33 e 38 a
// 41): os dois são da gravação, então o dado numa edição aparece nas outras.
// No celular, só o ♥ fica à vista (decisão 0097).

import { useQuery } from '@tanstack/react-query'
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type Ref,
} from 'react'
import { Link, useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import { AcoesDaFaixa } from '../../componentes/AcoesDaFaixa'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { EsqueletoDeFaixas } from '../../componentes/Esqueleto'
import { CoracaoDaFaixa } from '../../componentes/CoracaoDaFaixa'
import { LINK } from '../../componentes/estilos'
import {
  IconeEditar,
  IconeEstrela,
  IconeNaLista,
} from '../../componentes/icones'
import { useAlternarFavorita } from '../../componentes/useAlternarFavorita'
import { useCelular } from '../../componentes/useCelular'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import type {
  AnotacaoDaFaixa as Anotacao,
  Favorita,
  ItemDeLista,
  Lista,
  RetratoDeAlbum,
} from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import {
  useAnotacoesDasFaixas,
  useFavoritasDasFaixas,
} from '../../dados/consultasDoAlbum'
import type { FaixaParaGuardar } from '../../dados/registro'
import { contarFaixas } from '../../dominio/edicoes'
import {
  duracaoDaEdicao,
  faixasDaEdicao,
  formatarDuracao,
  formatarDuracaoTotal,
  type DiscoDaEdicao,
  type Faixa,
} from '../../dominio/faixas'
import { favoritasNaEdicao } from '../../dominio/favoritas'
import { textoDaNota } from '../../dominio/registro'

/**
 * Até quantas faixas a lista do Álbum mostra inteira no computador, e quantas
 * ficam à vista, no mínimo, nas maiores: rolar por uma ou duas não compensa.
 */
const FAIXAS_SEM_ROLAGEM = 12
const FAIXAS_A_VISTA = 10

export function Faixas({
  disco,
  retrato,
  grande = false,
}: {
  disco: { id: string; data?: string | null }
  retrato: RetratoDeAlbum
  /** Em Ouvindo agora: linhas grandes; a lista rola na altura que sobra. */
  grande?: boolean
}) {
  const id = useId()
  const { musicbrainz } = useFontesDaBusca()
  const [parametros] = useSearchParams()
  const pedida = parametros.get('edicao')
  const edicoes = useEdicaoDoAlbum(disco, pedida)
  const exibida = edicoes.lido?.exibida
  const edicaoId = exibida?.edicao.id ?? ''
  const consulta = useQuery({
    queryKey: ['faixas', edicaoId],
    queryFn: ({ signal }) => musicbrainz.faixas(edicaoId, { signal }),
    enabled: edicaoId !== '',
    select: (r) => faixasDaEdicao(r.dado),
  })
  const discos = consulta.data
  const todas = discos?.flatMap((d) => d.faixas) ?? []
  const gravacoes = todas.map((f) => f.gravacaoId)
  const guardadas = useFavoritasDasFaixas(retrato.albumId, gravacoes)
  const favoritas = favoritasNaEdicao(retrato.albumId, todas, guardadas ?? [])
  const colecoes = useListasDoUsuario()
  // A regra do ♥ vale para as listas (decisão 0025).
  const nasListas = favoritasNaEdicao(
    retrato.albumId,
    todas,
    colecoes?.itens ?? [],
  )
  const anotacoes = useAnotacoesDasFaixas(retrato.albumId, gravacoes)
  const anotadas = favoritasNaEdicao(retrato.albumId, todas, anotacoes ?? [])
  const total = discos && duracaoDaEdicao(discos)

  // Sem as edições não se sabe qual mostrar: o erro de uma ou de outra.
  const falha = edicoes.consulta.error ? edicoes.consulta : consulta

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className={`max-w-[40rem] min-w-0 ${grande ? 'tela-fixa:flex tela-fixa:max-h-full tela-fixa:flex-col' : 'row-span-2 scroll-mt-28 max-[1180px]:row-span-1 min-[1180px]:flex min-[1180px]:flex-col min-[1180px]:self-stretch'}`}
    >
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id={`${id}-titulo`} className="tipo-headline">
          Faixas
        </h2>
        {todas.length > 0 && (
          <p className="text-sm text-tinta-suave">
            {[
              todas.length === 1 ? '1 faixa' : `${todas.length} faixas`,
              total && formatarDuracaoTotal(total),
              favoritas.size > 0 &&
                (favoritas.size === 1
                  ? '1 favorita'
                  : `${favoritas.size} favoritas`),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {!grande && (
          <Link
            to={`/ouvindo/${disco.id}${pedida ? `?edicao=${pedida}` : ''}`}
            className={`${LINK} relative ml-auto text-sm font-semibold after:absolute after:-inset-x-2 after:-inset-y-3`}
          >
            Ouvindo agora
          </Link>
        )}
      </div>
      {falha.error instanceof ErroApi ? (
        <AvisoErro
          erro={falha.error}
          temDado={false}
          aoTentarDeNovo={() => void falha.refetch()}
        />
      ) : exibida === null || (discos && todas.length === 0) ? (
        <p className="text-tinta-suave">
          A Discoteca não tem as faixas desta edição.
        </p>
      ) : discos && guardadas && colecoes && anotacoes ? (
        <ListaDeFaixas
          discos={discos}
          favoritas={favoritas}
          listas={colecoes.listas}
          nasListas={nasListas}
          anotadas={anotadas}
          pedida={parametros.get('faixa')}
          retrato={retrato}
          edicaoId={edicaoId}
          rotuladaPor={`${id}-titulo`}
          grande={grande}
        />
      ) : (
        <div className="relative border-y border-linha">
          <EsqueletoDeFaixas
            // Pelo menos cinco: a cena da espera cabe em cima delas.
            quantas={Math.max(
              5,
              Math.min((exibida && contarFaixas(exibida.edicao)) || 10, 10),
            )}
            grande={grande}
          />
          <EscolhendoODisco
            texto="Carregando as faixas…"
            pedido={{ tipo: 'album', id: disco.id }}
            className="absolute inset-x-0 top-14 mx-auto w-fit rounded-md bg-fundo px-6 py-5"
          />
        </div>
      )}
    </section>
  )
}

function ListaDeFaixas({
  discos,
  favoritas,
  listas,
  nasListas,
  anotadas,
  pedida,
  retrato,
  edicaoId,
  rotuladaPor,
  grande,
}: {
  discos: readonly DiscoDaEdicao[]
  favoritas: ReadonlyMap<string, readonly Favorita[]>
  listas: readonly Lista[]
  /** Os itens de lista de cada faixa, pelo id da faixa. */
  nasListas: ReadonlyMap<string, readonly ItemDeLista[]>
  /** A nota e a anotação de cada faixa, pelo id da faixa. */
  anotadas: ReadonlyMap<string, readonly Anotacao[]>
  /** A gravação do endereço (`?faixa=`). */
  pedida: string | null
  retrato: RetratoDeAlbum
  edicaoId: string
  rotuladaPor: string
  grande: boolean
}) {
  const alternar = useAlternarFavorita()
  const celular = useCelular()
  const total = discos.reduce((n, d) => n + d.faixas.length, 0)
  const rola = !grande && total > FAIXAS_SEM_ROLAGEM
  const lista = useAlturaMinima(rola, edicaoId)
  const destacada = useRef<HTMLLIElement>(null)
  const jaVista = useRef<string>(null)
  const idDaDestacada = discos
    .flatMap((d) => d.faixas)
    .find((f) => f.gravacaoId === pedida)?.faixaId

  // Uma vez por endereço: trocar de edição depois não puxa a página de volta.
  useEffect(() => {
    if (!destacada.current || jaVista.current === pedida) return
    jaVista.current = pedida
    destacada.current.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [pedida, idDaDestacada])

  const paraGuardar = (disco: number, faixa: Faixa): FaixaParaGuardar => ({
    gravacaoId: faixa.gravacaoId,
    albumId: retrato.albumId,
    edicaoId,
    retrato: {
      titulo: faixa.titulo,
      posicao: `${disco}.${faixa.posicao}`,
      album: retrato,
    },
  })

  return (
    // No Álbum, a lista longa rola por dentro no computador (decisão 0079). Em
    // duas colunas, ela fica fora do fluxo: quem dá a altura é a coluna de Sua
    // escuta, e nunca menos de dez faixas. No celular, todas: uma lista que
    // rola dentro da página prende o dedo. Em Ouvindo agora, a altura que sobrar.
    <div
      className={
        grande
          ? 'tela-fixa:flex tela-fixa:min-h-0 tela-fixa:flex-col'
          : rola
            ? 'min-[1180px]:relative min-[1180px]:min-h-(--altura-minima) min-[1180px]:flex-1'
            : ''
      }
    >
      <div
        ref={lista}
        className={`relative border-y border-linha ${grande ? 'tela-fixa:min-h-0 tela-fixa:overflow-y-auto' : ''} ${rola ? 'min-[760px]:max-h-(--altura-minima) min-[760px]:overflow-y-auto min-[1180px]:absolute min-[1180px]:inset-x-0 min-[1180px]:top-0 min-[1180px]:max-h-full' : ''}`}
      >
        {discos.map((disco) => {
          const id = `${rotuladaPor}-${disco.disco}`
          return (
            <div key={disco.disco}>
              {discos.length > 1 && (
                <h3
                  id={id}
                  className={`border-b border-linha py-2 text-sm font-semibold text-tinta-suave ${grande ? 'tela-fixa:sticky tela-fixa:top-0 tela-fixa:z-10 tela-fixa:bg-fundo' : `z-10 bg-fundo min-[760px]:sticky ${rola ? 'min-[760px]:top-0' : 'min-[760px]:top-[85px]'}`}`}
                >
                  Disco {disco.disco}
                </h3>
              )}
              <ol aria-labelledby={discos.length > 1 ? id : rotuladaPor}>
                {disco.faixas.map((faixa) => {
                  const aqui = faixa.faixaId === idDaDestacada
                  const paraOBanco = paraGuardar(disco.disco, faixa)
                  const daFaixa = anotadas.get(faixa.faixaId) ?? []
                  const itens = nasListas.get(faixa.faixaId) ?? []
                  return (
                    <LinhaDaFaixa
                      key={faixa.faixaId}
                      ref={aqui ? destacada : undefined}
                      faixa={faixa}
                      destacada={aqui}
                      grande={grande}
                      favorita={favoritas.has(faixa.faixaId)}
                      aoAlternar={() =>
                        void alternar(paraOBanco, favoritas.get(faixa.faixaId))
                      }
                      anotacao={grande ? undefined : daFaixa[0]?.texto}
                      marcas={
                        celular && (
                          <MarcasDaFaixa
                            anotacao={daFaixa[0]}
                            naLista={itens.length > 0}
                            comLapis={grande}
                          />
                        )
                      }
                    >
                      <AcoesDaFaixa
                        faixa={paraOBanco}
                        onde={
                          discos.length > 1
                            ? `Disco ${disco.disco}, faixa ${faixa.numero}`
                            : `Faixa ${faixa.numero}`
                        }
                        guardadas={daFaixa}
                        listas={listas}
                        itens={itens}
                      />
                    </LinhaDaFaixa>
                  )
                })}
              </ol>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * A altura das primeiras faixas e de metade da seguinte, que mostra que há
 * mais. É medida porque um título de duas linhas ou uma anotação muda a linha.
 */
function useAlturaMinima(rola: boolean, edicaoId: string) {
  const lista = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const elemento = lista.current
    const caixa = elemento?.parentElement
    if (!rola || !elemento || !caixa) return
    const medir = () => {
      const seguinte = elemento.querySelectorAll('li')[FAIXAS_A_VISTA]
      if (!seguinte) return
      const altura = seguinte.offsetTop + seguinte.offsetHeight / 2
      caixa.style.setProperty('--altura-minima', `${altura}px`)
    }
    medir()
    // Sem ResizeObserver (navegador antigo), fica a primeira medida.
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    for (const disco of elemento.children) observador.observe(disco)
    return () => observador.disconnect()
  }, [rola, edicaoId])
  return lista
}

/** O algarismo tabular alarga também os dois-pontos: eles ficam de fora. */
function Duracao({ ms }: { ms: number }) {
  return formatarDuracao(ms)
    .split(':')
    .map((parte, i) => (
      <Fragment key={i}>
        {i > 0 && <span className="normal-nums">:</span>}
        {parte}
      </Fragment>
    ))
}

/** O que a faixa já tem, à vista sem abrir o menu dela. */
function MarcasDaFaixa({
  anotacao,
  naLista,
  comLapis,
}: {
  anotacao: Anotacao | undefined
  naLista: boolean
  /** Onde o texto da anotação não aparece embaixo da linha. */
  comLapis: boolean
}) {
  return (
    <>
      {anotacao?.nota !== undefined && (
        <span className="ml-2.5 inline-flex items-center gap-1 align-bottom font-semibold text-tinta">
          <IconeEstrela className="size-3.5" />
          <span className="sr-only">Sua nota: </span>
          {textoDaNota(anotacao.nota)}
        </span>
      )}
      {comLapis && anotacao?.texto && (
        <span className="ml-2.5 inline-flex align-text-bottom text-destaque">
          <IconeEditar className="size-4" />
          <span className="sr-only">Com anotação</span>
        </span>
      )}
      {naLista && (
        <span className="ml-2.5 inline-flex align-text-bottom text-destaque">
          <IconeNaLista className="size-4" />
          <span className="sr-only">Numa lista</span>
        </span>
      )}
    </>
  )
}

function LinhaDaFaixa({
  ref,
  faixa,
  destacada,
  grande,
  favorita,
  aoAlternar,
  anotacao,
  marcas,
  children,
}: {
  ref?: Ref<HTMLLIElement>
  faixa: Faixa
  destacada: boolean
  grande: boolean
  favorita: boolean
  aoAlternar: () => void
  /** No Álbum, o começo do texto aparece embaixo da linha. */
  anotacao: string | undefined
  /** No celular, ao lado da duração: o que se guardou pelo menu. */
  marcas: ReactNode
  /** O lápis da anotação e o + das listas; no celular, o menu com os dois. */
  children: ReactNode
}) {
  return (
    <li
      ref={ref}
      aria-current={destacada || undefined}
      // Até 480px a duração desce para baixo do título, que não caberia ao lado
      // dos botões.
      className={`grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-x-2 border-linha/60 pl-2 max-[480px]:grid-cols-[2rem_minmax(0,1fr)_auto] max-[340px]:grid-cols-[1.25rem_minmax(0,1fr)_auto] max-[340px]:gap-x-1.5 max-[340px]:pl-1 not-first:border-t ${destacada ? 'bg-superficie outline-2 -outline-offset-2 outline-sulco-atual' : ''}`}
    >
      <span className="text-sm text-tinta-suave tabular-nums max-[480px]:row-span-2">
        {faixa.numero}
      </span>{' '}
      <span
        className={`leading-snug break-words max-[480px]:pt-2 min-[481px]:flex min-[481px]:items-center min-[481px]:py-2 ${grande ? 'text-xl max-[340px]:text-lg min-[481px]:min-h-16' : 'min-[481px]:min-h-12'}`}
      >
        {faixa.titulo}
      </span>{' '}
      <span className="text-sm text-tinta-suave tabular-nums max-[480px]:col-start-2 max-[480px]:row-start-2 max-[480px]:pb-2">
        {faixa.duracao !== null && <Duracao ms={faixa.duracao} />}
        {marcas}
      </span>
      <div className="flex max-[480px]:col-start-3 max-[480px]:row-span-2 max-[480px]:row-start-1">
        <CoracaoDaFaixa
          titulo={faixa.titulo}
          marcado={favorita}
          aoAlternar={aoAlternar}
        />
        {children}
      </div>
      {anotacao && (
        <p className="col-[2/-1] -mt-1 truncate pr-2 pb-2.5 text-sm text-tinta-suave">
          {anotacao}
        </p>
      )}
    </li>
  )
}
