import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ErroApi } from '../../api'
import { AvisoErro } from '../../componentes/AvisoErro'
import { Capa } from '../../componentes/Capa'
import {
  contarPorTipo,
  filtrarPorTipos,
  TIPOS_PADRAO,
  type DiscoDoArtista,
} from '../../dominio/discografia'
import type { TipoDeLancamento } from '../../dominio/tipos'
import { nomeDoTipo, TIPOS_NOS_CHIPS } from './nomesDosTipos'
import { useDiscografia } from './useDiscografia'

interface Props {
  mbid: string
  nome?: string
}

const ehPadrao = (tipos: ReadonlySet<TipoDeLancamento>) =>
  tipos.size === TIPOS_PADRAO.size &&
  [...TIPOS_PADRAO].every((t) => tipos.has(t))

/** "9 álbuns de estúdio originais, …" no padrão; fora dele, "27 discos, …". */
function resumo(quantos: number, padrao: boolean): string {
  if (padrao)
    return quantos === 1
      ? '1 álbum de estúdio original, em ordem de lançamento'
      : `${quantos} álbuns de estúdio originais, em ordem de lançamento`
  return quantos === 1
    ? '1 disco, em ordem de lançamento'
    : `${quantos} discos, em ordem de lançamento`
}

/**
 * Aba Discografia (histórias 21 a 25, decisão 0017): a tabela dos release
 * groups em ordem de lançamento original. Por padrão, só os álbuns de
 * estúdio; os chips somam outros tipos. Os discos de estúdio levam o número
 * da ordem deles na carreira, que não muda com o filtro.
 */
export function Discografia({ mbid, nome }: Props) {
  const consulta = useDiscografia(mbid)
  const [tipos, setTipos] =
    useState<ReadonlySet<TipoDeLancamento>>(TIPOS_PADRAO)
  const chipDoPadrao = useRef<HTMLButtonElement>(null)

  if (consulta.error instanceof ErroApi)
    return (
      <AvisoErro
        erro={consulta.error}
        temDado={false}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    )

  if (!consulta.data)
    return (
      <p role="status" className="text-tinta-suave">
        Carregando a discografia…
      </p>
    )

  const { discos, total } = consulta.data
  if (discos.length === 0)
    return (
      <p className="text-tinta-suave">
        O MusicBrainz não lista discos{nome ? ` de ${nome}` : ''}.
      </p>
    )
  const contagem = contarPorTipo(discos)
  const visiveis = filtrarPorTipos(discos, tipos)
  const padrao = ehPadrao(tipos)
  const numeros = new Map(
    discos.filter((d) => d.tipo === 'estudio').map((d, i) => [d.id, i + 1]),
  )

  function alternar(tipo: TipoDeLancamento) {
    setTipos((atuais) => {
      const novos = new Set(atuais)
      if (novos.has(tipo)) novos.delete(tipo)
      else novos.add(tipo)
      return novos
    })
  }

  function voltarAoPadrao() {
    setTipos(TIPOS_PADRAO)
    // O botão some ao voltar ao padrão: o foco vai para o chip do padrão.
    chipDoPadrao.current?.focus()
  }

  return (
    <section aria-labelledby="discografia-titulo">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <h2 id="discografia-titulo" className="tipo-headline">
          Discografia
        </h2>
        <p aria-live="polite" className="text-tinta-suave">
          {resumo(visiveis.length, padrao)}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="discografia-filtro"
        className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-linha pt-3.5 pb-4"
      >
        <span
          id="discografia-filtro"
          className="text-sm font-semibold text-tinta-suave"
        >
          Mostrar
        </span>
        <div className="flex flex-wrap gap-2">
          {TIPOS_NOS_CHIPS.filter(({ tipo }) => contagem.has(tipo)).map(
            ({ tipo, plural }) => {
              const marcado = tipos.has(tipo)
              const n = contagem.get(tipo) ?? 0
              return (
                <button
                  key={tipo}
                  ref={tipo === 'estudio' ? chipDoPadrao : undefined}
                  type="button"
                  aria-pressed={marcado}
                  aria-label={`${plural}, ${n}`}
                  onClick={() => alternar(tipo)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
                    marcado
                      ? 'border-tinta bg-tinta text-fundo'
                      : 'border-contorno text-tinta-suave hover:border-tinta-suave hover:text-tinta'
                  }`}
                >
                  {marcado && <Visto />}
                  {plural}
                  <span className="text-xs tabular-nums opacity-75">{n}</span>
                </button>
              )
            },
          )}
        </div>
        {!padrao && (
          <button
            type="button"
            onClick={voltarAoPadrao}
            className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-semibold transition-colors hover:bg-superficie"
          >
            Voltar ao padrão
          </button>
        )}
      </div>

      {discos.length < total && (
        <p className="mb-4 text-sm text-tinta-suave">
          O MusicBrainz lista {total} lançamentos; a Discoteca lê só{' '}
          {discos.length}, e algum disco pode ficar de fora.
        </p>
      )}

      {visiveis.length === 0 ? (
        <p className="py-6 text-tinta-suave">
          {tipos.size === 0
            ? 'Nenhum tipo marcado. Marque um tipo para ver os discos.'
            : 'Nenhum disco destes tipos.'}
        </p>
      ) : (
        // Até as colunas Situação, Sua nota e Crítica chegarem (F1-7, F1-11),
        // a tabela fica estreita: o ano perto do título (F5 da crítica).
        <div className="max-w-[52rem] overflow-x-auto">
          <table className="w-full border-collapse text-[15px]">
            <caption className="sr-only">
              Discografia de {nome ?? 'este artista'} em ordem de lançamento
            </caption>
            <thead>
              <tr className="border-b border-linha text-left text-sm text-tinta-suave">
                <th scope="col" className="w-12 py-2.5 pr-4 font-semibold">
                  Nº
                </th>
                <th scope="col" className="py-2.5 pr-4 font-semibold">
                  Disco
                </th>
                <th scope="col" className="w-20 py-2.5 font-semibold">
                  Ano
                </th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((disco) => (
                <LinhaDoDisco
                  key={disco.id}
                  disco={disco}
                  numero={numeros.get(disco.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function LinhaDoDisco({
  disco,
  numero,
}: {
  disco: DiscoDoArtista
  numero?: number
}) {
  return (
    <tr className="border-b border-linha/60">
      <td className="py-2 pr-4 text-tinta-suave tabular-nums">{numero}</td>
      <td className="py-2 pr-4">
        <span className="flex items-center gap-3.5">
          <Capa
            titulo={disco.titulo}
            releaseGroup={disco.id}
            className="w-12"
          />
          <span className="flex min-w-0 flex-col">
            <Link
              to={`/album/${disco.id}`}
              className="inline-flex min-h-6 items-center self-start underline decoration-destaque decoration-1 underline-offset-4 hover:text-destaque"
            >
              {disco.titulo}
            </Link>
            {disco.tipo !== 'estudio' && (
              <span className="text-sm text-tinta-suave">
                {nomeDoTipo(disco.tipo)}
              </span>
            )}
          </span>
        </span>
      </td>
      <td className="py-2 text-tinta-suave tabular-nums">{disco.ano ?? '–'}</td>
    </tr>
  )
}

function Visto() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="size-[15px] flex-none fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}
