// As notas no cabeçalho do artista (história 16, decisão 0046): Sua média e,
// com disco ouvido e avaliado, a crítica e o público dos mesmos discos. Antes
// da escuta nada disso é consultado (decisão 0027).

import { useQueries } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import type { RegistroDoArtista } from '../../dados/consultasDoRegistro'
import { IconeAbrir } from '../../componentes/icones'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import { comCriticasDaComunidade } from '../../dominio/correcoes'
import { criticaDoDisco } from '../../dominio/critica'
import { notaMedia, textoDaMedia } from '../../dominio/registro'

const discosComNota = (n: number) =>
  n === 1 ? '1 disco com nota' : `${n} discos com nota`

const discos = (n: number) => (n === 1 ? '1 disco' : `${n} discos`)

/** Sem nenhuma nota, nada: um traço não diz nada (decisão 0053). */
export function NotasDoArtista({ registro }: { registro: RegistroDoArtista }) {
  if (registro.media === null) return null
  return registro.comparaveis.length > 0 ? (
    <Comparadas
      media={registro.media}
      quantos={registro.discosComNota}
      ids={registro.comparaveis}
    />
  ) : (
    <SuaMedia media={registro.media} quantos={registro.discosComNota} />
  )
}

/**
 * No celular (decisão 0095), a média num botão, que abre as três barras; sem
 * disco para comparar, só o número. A crítica só é pedida ao abrir.
 */
export function MediaNoCelular({ registro }: { registro: RegistroDoArtista }) {
  const id = useId()
  const [aberta, setAberta] = useState(false)
  if (registro.media === null) return null
  const media = (
    <>
      Sua média{' '}
      <span className="font-cartaz text-2xl leading-none font-bold text-sulco-atual">
        {textoDaMedia(registro.media)}
      </span>
    </>
  )
  const classes =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-contorno px-3 font-semibold'
  if (registro.comparaveis.length === 0)
    return <p className={classes}>{media}</p>
  return (
    <>
      <button
        type="button"
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => setAberta((a) => !a)}
        className={`${classes} transition-colors hover:bg-superficie ${aberta ? 'bg-superficie' : ''}`}
      >
        {media}
        <IconeAbrir
          className={`size-5 transition-transform motion-reduce:transition-none ${aberta ? 'rotate-180' : ''}`}
        />
      </button>
      <div id={id} hidden={!aberta} className="basis-full text-left">
        {aberta && (
          <Comparadas
            media={registro.media}
            quantos={registro.discosComNota}
            ids={registro.comparaveis}
          />
        )}
      </div>
    </>
  )
}

function SuaMedia({ media, quantos }: { media: number; quantos: number }) {
  const id = useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="flex min-w-32 flex-col gap-1.5 rounded-md border border-contorno/45 px-5 py-3 max-[760px]:px-3.5"
    >
      <span id={id} className="text-sm text-tinta-suave">
        Sua média
      </span>
      <span className="tipo-numeral">{textoDaMedia(media)}</span>
      <span className="text-sm text-tinta-suave">{discosComNota(quantos)}</span>
    </div>
  )
}

/** Uma média de fora: de quantos discos veio; null sem nenhuma nota. */
interface MediaDeFora {
  media: number | null
  quantos: number
}

/** undefined enquanto falta resposta; o disco que falhou fica de fora. */
function resumir(
  consultas: ReadonlyArray<{
    isPending: boolean
    data?: number | null
  }>,
): MediaDeFora | undefined {
  if (consultas.some((c) => c.isPending)) return undefined
  const notas = consultas.flatMap(({ data }) => (data == null ? [] : [data]))
  return { media: notaMedia(notas), quantos: notas.length }
}

function Comparadas({
  media,
  quantos,
  ids,
}: {
  media: number
  quantos: number
  ids: readonly string[]
}) {
  const { musicbrainz, wikidata } = useFontesDaBusca()
  const correcoes = useMapaDeCorrecoes()
  // As mesmas chaves da aba Crítica do álbum: o que já se leu não volta à
  // rede. A prioridade baixa deixa a página do artista passar na frente.
  const critica = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['critica', id],
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        criticaDoDisco((await wikidata.avaliacoes(id, { signal })).dado),
      select: (dado: ReturnType<typeof criticaDoDisco>) =>
        comCriticasDaComunidade(dado, correcoes.doDisco(id).criticas).media,
    })),
    combine: resumir,
  })
  const publico = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['publico', id],
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        (
          await musicbrainz.notaDoPublico(id, {
            signal,
            prioridade: 'baixa',
          })
        ).dado,
      select: (dado: { nota: number } | null) => dado?.nota ?? null,
    })),
    combine: resumir,
  })

  return (
    <ul
      aria-label="Sua média, a da crítica e a do público"
      className="grid max-w-[380px] min-w-[272px] flex-1 content-center gap-[11px] rounded-md border border-contorno/45 px-4 py-3 max-[760px]:max-w-none max-[760px]:basis-full"
    >
      <Linha
        nome="Você"
        nota={{ media, quantos }}
        cor="bg-sulco-atual"
        vazia=""
      />
      <Linha
        nome="Crítica"
        nota={critica}
        cor="bg-tinta"
        vazia="Sem notas da crítica"
      />
      <Linha
        nome="Público"
        nota={publico}
        cor="bg-sulco-apagado"
        vazia="Sem votos do público"
      />
    </ul>
  )
}

function Linha({
  nome,
  nota,
  cor,
  vazia,
}: {
  nome: string
  nota: MediaDeFora | undefined
  cor: string
  vazia: string
}) {
  return (
    <li className="grid min-h-[26px] grid-cols-[7rem_minmax(0,1fr)_2.25rem] items-center gap-x-3">
      <span className="text-sm leading-tight font-semibold whitespace-nowrap">
        {nome}
        {nota && nota.media !== null && (
          <span className="ml-1.5 text-xs font-normal text-tinta-suave">
            {discos(nota.quantos)}
          </span>
        )}
      </span>
      {!nota || nota.media === null ? (
        <span className="col-span-2 text-sm text-tinta-suave">
          {nota ? vazia : 'Buscando…'}
        </span>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="h-2 overflow-hidden rounded-[2px] bg-contorno/25"
          >
            <span
              className={`block h-full ${cor}`}
              style={{ width: `${nota.media * 20}%` }}
            />
          </span>
          <span className="text-right font-cartaz text-2xl leading-none font-bold">
            {textoDaMedia(nota.media)}
            <span className="sr-only"> de 5 estrelas</span>
          </span>
        </>
      )}
    </li>
  )
}
