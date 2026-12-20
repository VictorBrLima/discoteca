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
import { useSearchParams } from 'react-router'
import { ErroApi } from '../../api'
import { AvisoErro } from '../../componentes/AvisoErro'
import { useAvisar } from '../../componentes/avisos'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { IconeCoracao } from '../../componentes/icones'
import { MenuDeListas } from '../../componentes/MenuDeListas'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import type {
  Favorita,
  ItemDeLista,
  Lista,
  RetratoDeAlbum,
} from '../../dados/banco'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { useFavoritasDasFaixas } from '../../dados/consultasDoAlbum'
import { useRegistro } from '../../dados/contextoBanco'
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
}: {
  disco: { id: string; data?: string | null }
  retrato: RetratoDeAlbum
}) {
  const id = useId()
  const { musicbrainz } = useFontesDaBusca()
  const [parametros] = useSearchParams()
  const edicoes = useEdicaoDoAlbum(disco, parametros.get('edicao'))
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
  const guardadas = useFavoritasDasFaixas(
    retrato.albumId,
    todas.map((f) => f.gravacaoId),
  )
  const favoritas = favoritasNaEdicao(retrato.albumId, todas, guardadas ?? [])
  const colecoes = useListasDoUsuario()
  // A regra do ♥ vale para as listas (decisão 0025).
  const nasListas = favoritasNaEdicao(
    retrato.albumId,
    todas,
    colecoes?.itens ?? [],
  )
  const total = discos && duracaoDaEdicao(discos)

  // Sem as edições não se sabe qual mostrar: o erro de uma ou de outra.
  const falha = edicoes.consulta.error ? edicoes.consulta : consulta

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="row-span-2 max-w-[40rem] min-w-0 scroll-mt-28 max-[1180px]:row-span-1"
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
      ) : discos && guardadas && colecoes ? (
        <ListaDeFaixas
          discos={discos}
          favoritas={favoritas}
          listas={colecoes.listas}
          nasListas={nasListas}
          pedida={parametros.get('faixa')}
          retrato={retrato}
          edicaoId={edicaoId}
          rotuladaPor={`${id}-titulo`}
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
  pedida,
  retrato,
  edicaoId,
  rotuladaPor,
}: {
  discos: readonly DiscoDaEdicao[]
  favoritas: ReadonlyMap<string, readonly Favorita[]>
  listas: readonly Lista[]
  /** Os itens de lista de cada faixa, pelo id da faixa. */
  nasListas: ReadonlyMap<string, readonly ItemDeLista[]>
  /** A gravação do endereço (`?faixa=`). */
  pedida: string | null
  retrato: RetratoDeAlbum
  edicaoId: string
  rotuladaPor: string
}) {
  const registro = useRegistro()
  const avisar = useAvisar()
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

  async function alternar(disco: number, faixa: Faixa) {
    const dadas = favoritas.get(faixa.faixaId)
    try {
      const desfazer = dadas
        ? await registro.desfavoritarFaixa(dadas.map((f) => f.id))
        : await registro.favoritarFaixa(paraGuardar(disco, faixa))
      avisar({
        texto: dadas
          ? `${faixa.titulo} saiu das suas favoritas.`
          : `${faixa.titulo} está nas suas favoritas.`,
        desfazer,
        // Um aviso de ♥ de faixa por vez: em série, eles cobririam a lista.
        // Para desfazer um mais antigo, basta tocar nele de novo.
        muda: ['coracao-de-faixa'],
      })
    } catch {
      avisar({ texto: 'Não deu para guardar o ♥. Tente de novo.' })
    }
  }

  return (
    // Dez linhas e meia à vista: a cortada mostra que há mais.
    <div className="relative max-h-[510px] overflow-y-auto border-y border-linha">
      {discos.map((disco) => {
        const id = `${rotuladaPor}-${disco.disco}`
        return (
          <div key={disco.disco}>
            {discos.length > 1 && (
              <h3
                id={id}
                className="sticky top-0 z-10 border-b border-linha bg-fundo py-2 text-sm font-semibold text-tinta-suave"
              >
                Disco {disco.disco}
              </h3>
            )}
            <ol aria-labelledby={discos.length > 1 ? id : rotuladaPor}>
              {disco.faixas.map((faixa) => {
                const aqui = faixa.faixaId === idDaDestacada
                return (
                  <LinhaDaFaixa
                    key={faixa.faixaId}
                    ref={aqui ? destacada : undefined}
                    faixa={faixa}
                    destacada={aqui}
                    favorita={favoritas.has(faixa.faixaId)}
                    aoAlternar={() => void alternar(disco.disco, faixa)}
                  >
                    <MenuDeListas
                      faixa={paraGuardar(disco.disco, faixa)}
                      listas={listas}
                      itens={nasListas.get(faixa.faixaId) ?? []}
                    />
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
  favorita,
  aoAlternar,
  children,
}: {
  ref?: Ref<HTMLLIElement>
  faixa: Faixa
  destacada: boolean
  favorita: boolean
  aoAlternar: () => void
  /** O + das listas. */
  children: ReactNode
}) {
  return (
    <li
      ref={ref}
      aria-current={destacada || undefined}
      className={`grid min-h-12 grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-x-2 border-linha/60 pl-2 max-[340px]:grid-cols-[1.25rem_minmax(0,1fr)_auto_auto] max-[340px]:gap-x-1.5 max-[340px]:pl-1 not-first:border-t ${destacada ? 'bg-superficie outline-2 -outline-offset-2 outline-sulco-atual' : ''}`}
    >
      <span className="text-sm text-tinta-suave tabular-nums">
        {faixa.numero}
      </span>{' '}
      <span className="py-2 leading-snug break-words">{faixa.titulo}</span>{' '}
      <span className="text-sm text-tinta-suave tabular-nums">
        {faixa.duracao !== null && <Duracao ms={faixa.duracao} />}
      </span>
      <div className="flex">
        <button
          type="button"
          aria-pressed={favorita}
          aria-label={`Favoritar ${faixa.titulo}`}
          onClick={aoAlternar}
          className={`inline-flex size-11 items-center justify-center rounded-md -outline-offset-4 transition-colors hover:bg-superficie-elevada ${favorita ? 'text-coracao' : 'text-tinta-suave hover:text-tinta'}`}
        >
          <IconeCoracao marcado={favorita} />
        </button>
        {children}
      </div>
    </li>
  )
}
