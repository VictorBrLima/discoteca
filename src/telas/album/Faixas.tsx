// As faixas da edição exibida, com o ♥ e o + das listas (histórias 33 e 38 a
// 41): os dois são da gravação, então o dado numa edição aparece nas outras.

import { useQuery } from '@tanstack/react-query'
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type Ref,
} from 'react'
import { Link, useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import {
  AnotacaoDaFaixa,
  AnotacaoSobOTitulo,
} from '../../componentes/AnotacaoDaFaixa'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { CoracaoDaFaixa } from '../../componentes/CoracaoDaFaixa'
import { LINK } from '../../componentes/estilos'
import { MenuDeListas } from '../../componentes/MenuDeListas'
import { useAlternarFavorita } from '../../componentes/useAlternarFavorita'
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
import {
  duracaoDaEdicao,
  faixasDaEdicao,
  formatarDuracao,
  formatarDuracaoTotal,
  type DiscoDaEdicao,
  type Faixa,
} from '../../dominio/faixas'
import { favoritasNaEdicao } from '../../dominio/favoritas'

export function Faixas({
  disco,
  retrato,
  grande = false,
}: {
  disco: { id: string; data?: string | null }
  retrato: RetratoDeAlbum
  /** Em Ouvindo agora: linhas grandes, com a anotação no lugar do +. */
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
      className={`max-w-[40rem] min-w-0 ${grande ? '' : 'row-span-2 scroll-mt-28 max-[1180px]:row-span-1'}`}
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
          O MusicBrainz não tem as faixas desta edição.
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
        <p role="status" className="text-tinta-suave">
          Carregando as faixas…
        </p>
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
    // Dez linhas e meia à vista: a cortada mostra que há mais.
    <div
      className={`relative border-y border-linha ${grande ? '' : 'max-h-[510px] overflow-y-auto'}`}
    >
      {discos.map((disco) => {
        const id = `${rotuladaPor}-${disco.disco}`
        return (
          <div key={disco.disco}>
            {discos.length > 1 && (
              <h3
                id={id}
                className={`border-b border-linha py-2 text-sm font-semibold text-tinta-suave ${grande ? '' : 'sticky top-0 z-10 bg-fundo'}`}
              >
                Disco {disco.disco}
              </h3>
            )}
            <ol aria-labelledby={discos.length > 1 ? id : rotuladaPor}>
              {disco.faixas.map((faixa) => {
                const aqui = faixa.faixaId === idDaDestacada
                const daFaixa = {
                  faixa: paraGuardar(disco.disco, faixa),
                  listas,
                  itens: nasListas.get(faixa.faixaId) ?? [],
                }
                const daAnotacao = {
                  ...daFaixa,
                  onde:
                    discos.length > 1
                      ? `Disco ${disco.disco}, faixa ${faixa.numero}`
                      : `Faixa ${faixa.numero}`,
                  guardadas: anotadas.get(faixa.faixaId) ?? [],
                }
                return (
                  <LinhaDaFaixa
                    key={faixa.faixaId}
                    ref={aqui ? destacada : undefined}
                    faixa={faixa}
                    destacada={aqui}
                    grande={grande}
                    favorita={favoritas.has(faixa.faixaId)}
                    aoAlternar={() =>
                      void alternar(daFaixa.faixa, favoritas.get(faixa.faixaId))
                    }
                    sobOTitulo={
                      !grande && <AnotacaoSobOTitulo {...daAnotacao} />
                    }
                  >
                    {grande ? (
                      <AnotacaoDaFaixa {...daAnotacao} />
                    ) : (
                      <MenuDeListas {...daFaixa} />
                    )}
                  </LinhaDaFaixa>
                )
              })}
            </ol>
          </div>
        )
      })}
    </div>
  )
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

function LinhaDaFaixa({
  ref,
  faixa,
  destacada,
  grande,
  favorita,
  aoAlternar,
  sobOTitulo,
  children,
}: {
  ref?: Ref<HTMLLIElement>
  faixa: Faixa
  destacada: boolean
  grande: boolean
  favorita: boolean
  aoAlternar: () => void
  /** No Álbum, a nota e a anotação guardadas. */
  sobOTitulo: ReactNode
  /** O + das listas ou a anotação. */
  children: ReactNode
}) {
  return (
    <li
      ref={ref}
      aria-current={destacada || undefined}
      className={`grid ${grande ? 'min-h-16' : 'min-h-12'} grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-x-2 border-linha/60 pl-2 max-[340px]:grid-cols-[1.25rem_minmax(0,1fr)_auto_auto] max-[340px]:gap-x-1.5 max-[340px]:pl-1 not-first:border-t ${destacada ? 'bg-superficie outline-2 -outline-offset-2 outline-sulco-atual' : ''}`}
    >
      <span className="text-sm text-tinta-suave tabular-nums">
        {faixa.numero}
      </span>{' '}
      <div className="min-w-0">
        <span
          className={`block py-2 leading-snug break-words ${grande ? 'text-xl max-[340px]:text-lg' : ''}`}
        >
          {faixa.titulo}
        </span>
        {sobOTitulo}
      </div>{' '}
      <span className="text-sm text-tinta-suave tabular-nums">
        {faixa.duracao !== null && <Duracao ms={faixa.duracao} />}
      </span>
      <div className="flex">
        <CoracaoDaFaixa
          titulo={faixa.titulo}
          marcado={favorita}
          aoAlternar={aoAlternar}
        />
        {children}
      </div>
    </li>
  )
}
