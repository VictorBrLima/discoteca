// O alto da página do artista no celular (decisão 0095): na Visão geral, a
// foto de ponta a ponta; nas outras abas, uma linha com o nome.

import type { ReactNode } from 'react'
import type { ArtistaMB } from '../../api/musicbrainz'
import { Esqueleto } from '../../componentes/Esqueleto'
import { FotoNaFaixa } from '../../componentes/FotoNaFaixa'
import { Voltar } from '../../componentes/Voltar'
import type { ArtistaConhecido } from '../../dados/conhecidos'
import type { JornadaLida } from '../../dados/consultasDaJornada'
import type { DiscoDaDiscografia } from '../../dominio/jornada'
import { MaisDoArtista } from './MaisDoArtista'
import { SeuRegistro, type Marcado } from './SeuRegistro'
import { SuaJornadaNoCelular } from './SuaJornada'

interface Props {
  mbid: string
  artista?: ArtistaConhecido
  /** O que o MusicBrainz respondeu. */
  lido?: ArtistaMB
}

function Titulo({
  artista,
  className,
}: {
  artista?: ArtistaConhecido
  className: string
}) {
  return (
    <h1
      id="artista-titulo"
      tabIndex={-1}
      className={`break-words outline-none ${className} ${artista ? '' : 'text-tinta-suave'}`}
    >
      {artista?.name ?? (
        <>
          <span className="sr-only">Carregando…</span>
          <Esqueleto className="mx-auto h-[0.9em] w-4/5 max-w-[5em]" />
        </>
      )}
    </h1>
  )
}

const Mais = ({ mbid, artista, lido }: Props): ReactNode =>
  artista && <MaisDoArtista mbid={mbid} nome={artista.name} lido={lido} />

export function AltoNoCelular({
  mbid,
  artista,
  lido,
  foto,
  buscandoFoto,
  linhas,
  discos,
  jornada,
  marcado,
}: Props & {
  foto?: string
  buscandoFoto: boolean
  /** Embaixo do nome: undefined ainda vem; null não existe. */
  linhas: readonly (string | null | undefined)[]
  discos: readonly DiscoDaDiscografia[] | undefined
  jornada: JornadaLida | null | undefined
  marcado: Marcado
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      <div className="z-10 col-start-1 row-start-1 conteudo flex w-full items-center justify-between gap-3 self-start pt-4">
        <Voltar sobreACapa />
        <Mais mbid={mbid} artista={artista} lido={lido} />
      </div>
      <FotoNaFaixa
        nome={artista?.name ?? ''}
        foto={foto}
        carregando={!artista || buscandoFoto}
        className="col-start-1 row-start-1"
      />
      <div className="relative z-10 -mt-2.5 conteudo w-full text-center">
        <Titulo artista={artista} className="tipo-display" />
        <div className="mt-2.5 text-[15px] text-tinta-suave">
          {linhas.map((linha, i) =>
            linha === undefined ? (
              <Esqueleto key={i} className="mx-auto mt-2 h-4 w-1/2" />
            ) : (
              linha !== null && <p key={i}>{linha}</p>
            ),
          )}
        </div>
        {artista && (
          <SeuRegistro
            mbid={mbid}
            nome={artista.name}
            discos={discos}
            comJornada={!!jornada}
            marcado={marcado}
          />
        )}
      </div>
      {jornada && (
        <div className="conteudo w-full">
          <SuaJornadaNoCelular mbid={mbid} jornada={jornada} />
        </div>
      )}
    </div>
  )
}

export function AltoCurto({ mbid, artista, lido }: Props) {
  return (
    <div className="conteudo flex items-center gap-3 pt-3 pb-1">
      <div className="flex-none">
        <Voltar soSetaNoCelular />
      </div>
      <Titulo
        artista={artista}
        className="min-w-0 flex-1 tipo-display-compacto"
      />
      <Mais mbid={mbid} artista={artista} lido={lido} />
    </div>
  )
}
