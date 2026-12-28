// Os discos da Biblioteca em grade de capas ou em lista. Cada um mostra o que
// o usuário guardou e abre o Álbum, onde se registra (decisão 0026).

import { Link } from 'react-router'
import { Capa } from '../../componentes/Capa'
import { EstrelasDeLeitura } from '../../componentes/Estrelas'
import { IconeCoracao } from '../../componentes/icones'
import { MarcaDaSituacao } from '../../componentes/MenuDeSituacao'
import type { RetratoDeAlbum } from '../../dados/banco'
import type { VisaoDaBiblioteca } from '../../dados/consultasDaBiblioteca'
import type { DiscoDaBiblioteca } from '../../dominio/biblioteca'
import { NOMES_DAS_SITUACOES, type Situacao } from '../../dominio/registro'

export function Discos({
  discos,
  visao,
  rotulo = 'Discos',
}: {
  discos: readonly DiscoDaBiblioteca[]
  visao: VisaoDaBiblioteca
  /** O nome da lista para leitores de tela. */
  rotulo?: string
}) {
  const Item = visao === 'grade' ? NaGrade : NaLista
  return (
    <ul
      aria-label={rotulo}
      className={
        visao === 'grade'
          ? 'grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-x-6 gap-y-8 max-[760px]:grid-cols-2 max-[760px]:gap-x-4 max-[760px]:gap-y-6'
          : 'max-w-[64rem] border-y border-linha'
      }
    >
      {discos.map((disco) => (
        <Item key={disco.retrato.albumId} disco={disco} />
      ))}
    </ul>
  )
}

function NaGrade({ disco }: { disco: DiscoDaBiblioteca }) {
  const { retrato, situacao, favorito, nota } = disco
  return (
    <li className="group relative flex min-w-0 flex-col">
      <Capa
        titulo={retrato.titulo}
        releaseGroup={retrato.albumId}
        className="mb-2.5 w-full transition-opacity group-hover:opacity-85"
      />
      <LinkDoDisco retrato={retrato} />
      <div className="mt-2 flex flex-col gap-1.5">
        {(situacao || favorito) && (
          <span className="flex min-h-5 items-center">
            {situacao && <Etiqueta situacao={situacao} />}
            {favorito && <Favorito className="ml-auto" />}
          </span>
        )}
        {nota !== undefined && <EstrelasDeLeitura nota={nota} />}
      </div>
    </li>
  )
}

function NaLista({ disco }: { disco: DiscoDaBiblioteca }) {
  const { retrato, situacao, favorito, nota } = disco
  return (
    <li className="group relative flex items-center gap-3.5 border-linha/60 py-2.5 not-first:border-t">
      <Capa
        titulo={retrato.titulo}
        releaseGroup={retrato.albumId}
        className="w-12"
      />
      {/* No celular, a situação e a nota descem para baixo do nome. */}
      <div className="flex min-w-0 flex-1 items-center gap-x-6 max-[760px]:flex-col max-[760px]:items-start max-[760px]:gap-y-1.5">
        <LinkDoDisco retrato={retrato} className="flex-1 max-[760px]:w-full" />
        {(situacao || nota !== undefined) && (
          <div className="flex flex-none items-center gap-x-4">
            {/* Larguras fixas: as estrelas começam no mesmo ponto em toda linha. */}
            <span className="flex min-[760px]:w-28 max-[760px]:empty:hidden">
              {situacao && <Etiqueta situacao={situacao} />}
            </span>
            <span className="flex min-[760px]:w-[98px]">
              {nota !== undefined && <EstrelasDeLeitura nota={nota} />}
            </span>
          </div>
        )}
      </div>
      <span className="flex w-5 flex-none">{favorito && <Favorito />}</span>
    </li>
  )
}

/** O link cobre o disco inteiro: a capa e as marcas também abrem o Álbum. */
function LinkDoDisco({
  retrato,
  className = '',
}: {
  retrato: RetratoDeAlbum
  className?: string
}) {
  return (
    <Link
      to={`/album/${retrato.albumId}`}
      className={`block min-w-0 rounded-sm no-underline after:absolute after:inset-0 after:rounded-sm focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-destaque ${className}`}
    >
      <span className="line-clamp-2 leading-snug font-semibold break-words group-hover:underline">
        {retrato.titulo}
      </span>{' '}
      <span className="line-clamp-2 text-sm break-words text-tinta-suave">
        {retrato.artista}
        {retrato.ano !== null && ` · ${retrato.ano}`}
      </span>
    </Link>
  )
}

function Etiqueta({ situacao }: { situacao: Situacao }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
      <MarcaDaSituacao situacao={situacao} />
      {NOMES_DAS_SITUACOES[situacao]}
    </span>
  )
}

function Favorito({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Favorito"
      className={`flex text-coracao ${className}`}
    >
      <IconeCoracao marcado className="size-[18px]" />
    </span>
  )
}
