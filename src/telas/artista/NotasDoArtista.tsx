// As notas no cabeçalho do artista (história 16, decisão 0046): Sua média e,
// com disco ouvido e avaliado, a crítica e o público dos mesmos discos. Antes
// da escuta nada disso é consultado (decisão 0027).

import { useQueries } from '@tanstack/react-query'
import { useId } from 'react'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import type { RegistroDoArtista } from '../../dados/consultasDoRegistro'
import { criticaDoDisco } from '../../dominio/critica'
import { notaMedia } from '../../dominio/registro'

/** A média é sempre com uma casa, como no mockup: "4,0". */
const textoDaMedia = (media: number) =>
  media.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

function discosComNota(n: number): string {
  if (n === 0) return 'Nenhum disco com nota'
  return n === 1 ? '1 disco com nota' : `${n} discos com nota`
}

const discos = (n: number) => (n === 1 ? '1 disco' : `${n} discos`)

export function NotasDoArtista({ registro }: { registro: RegistroDoArtista }) {
  return registro.media !== null && registro.comparaveis.length > 0 ? (
    <Comparadas
      media={registro.media}
      quantos={registro.discosComNota}
      ids={registro.comparaveis}
    />
  ) : (
    <SuaMedia media={registro.media} quantos={registro.discosComNota} />
  )
}

function SuaMedia({
  media,
  quantos,
}: {
  media: number | null
  quantos: number
}) {
  const id = useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="flex min-w-32 flex-col rounded-md border border-contorno/45 px-5 py-2.5 max-[760px]:px-3 max-[760px]:py-2"
    >
      <span id={id} className="text-[13px] text-tinta-suave">
        Sua média
      </span>
      <span className="tipo-numeral max-[760px]:text-[36px]">
        {media === null ? (
          <span aria-hidden="true">–</span>
        ) : (
          textoDaMedia(media)
        )}
      </span>
      <span className="text-xs text-tinta-suave">{discosComNota(quantos)}</span>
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
  // As mesmas chaves da aba Crítica do álbum: o que já se leu não volta à
  // rede. A prioridade baixa deixa a página do artista passar na frente.
  const critica = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['critica', id],
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        criticaDoDisco((await wikidata.avaliacoes(id, { signal })).dado),
      select: (dado: ReturnType<typeof criticaDoDisco>) => dado.media,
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
      className="grid max-w-[380px] min-w-[272px] flex-1 content-center gap-1 rounded-md border border-contorno/45 px-4 py-2.5 max-[760px]:max-w-none max-[760px]:basis-full"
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
