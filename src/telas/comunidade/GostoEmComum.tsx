// A compatibilidade de gosto na página da pessoa (decisão 0068): só com as
// notas que ela publicou e eu posso ver.

import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import type { Perfil } from '../../conta/comunidade'
import type { Nota } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import {
  compararGosto,
  DISCOS_PARA_COMPARAR,
  nomeDoGosto,
  type DiscoEmComum,
} from '../../dominio/gosto'
import { textoDaNota } from '../../dominio/registro'
import { useNotasDaPessoa } from './useComunidade'

export function GostoEmComum({ pessoa }: { pessoa: Perfil }) {
  const banco = useBanco()
  const { data: dela } = useNotasDaPessoa(pessoa.id)
  const minhas = useLiveQuery(async () => {
    const itens = await banco.biblioteca.toArray()
    return new Map<string, Nota>(
      itens.flatMap((i) =>
        i.nota === undefined ? [] : [[i.albumId, i.nota] as const],
      ),
    )
  }, [banco])
  const gosto = useMemo(
    () => (minhas && dela ? compararGosto(minhas, dela) : undefined),
    [minhas, dela],
  )
  // Sem nenhuma nota publicada, não há o que comparar.
  if (!gosto || dela?.length === 0) return null
  const { percentual, emComum, concordam, discordam } = gosto

  return (
    <section aria-labelledby="pessoa-gosto" className="mt-10">
      <h2 id="pessoa-gosto" className="border-b border-linha pb-2 tipo-titulo">
        Gosto em comum
      </h2>
      {percentual === undefined ? (
        <p className="mt-4 max-w-[60ch] text-tinta-suave">
          A comparação aparece quando vocês dois tiverem dado nota a{' '}
          {DISCOS_PARA_COMPARAR} discos iguais.{' '}
          {emComum === 0
            ? 'Por enquanto, nenhum.'
            : `Por enquanto, ${emComum}.`}
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="tipo-display-compacto leading-none! tabular-nums">
              {percentual}%
            </p>
            <p className="min-w-0 flex-1 basis-52">
              <span className="block font-semibold">
                {nomeDoGosto(percentual)}
              </span>
              <span className="block text-sm text-tinta-suave">
                nos {emComum} discos que vocês dois avaliaram
              </span>
            </p>
          </div>
          {(concordam.length > 0 || discordam.length > 0) && (
            <div className="mt-6 grid grid-cols-2 gap-x-10 gap-y-8 max-[760px]:grid-cols-1">
              <Discos
                nome="Onde concordam"
                discos={concordam}
                arroba={pessoa.arroba}
              />
              <Discos
                nome="Onde discordam"
                discos={discordam}
                arroba={pessoa.arroba}
              />
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Discos({
  nome,
  discos,
  arroba,
}: {
  nome: string
  discos: DiscoEmComum[]
  arroba: string
}) {
  if (discos.length === 0) return null
  return (
    <div className="min-w-0">
      <h3 className="tipo-rotulo">{nome}</h3>
      <ul className="mt-2">
        {discos.map(({ retrato, minha, dela }) => (
          <li
            key={retrato.albumId}
            className="border-linha/60 not-first:border-t"
          >
            <Link
              to={`/album/${retrato.albumId}`}
              className="group flex min-h-16 items-center gap-3 py-2"
            >
              <Capa
                titulo={retrato.titulo}
                releaseGroup={retrato.albumId}
                className="size-12"
              />
              <span className="min-w-0">
                <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
                  {retrato.titulo}
                </span>{' '}
                <span className="line-clamp-2 text-sm break-words text-tinta-suave">
                  você {textoDaNota(minha)} · @{arroba} {textoDaNota(dela)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
