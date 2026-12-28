import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { ArtistaMB } from '../../api/musicbrainz'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { Esqueleto } from '../../componentes/Esqueleto'
import { FotoComoLP } from '../../componentes/FotoComoLP'
import { metaDoArtista } from '../../componentes/metaDoArtista'
import { useCelular } from '../../componentes/useCelular'
import { Voltar } from '../../componentes/Voltar'
import type { ArtistaConhecido } from '../../dados/conhecidos'
import { useJornada } from '../../dados/consultasDaJornada'
import { useRegistro } from '../../dados/contextoBanco'
import type { Aba } from './abas'
import { AbasDoArtista } from './AbasDoArtista'
import { AltoCurto, AltoNoCelular } from './CabecalhoNoCelular'
import { resumoDosDiscos } from './resumoDosDiscos'
import { SeuRegistro } from './SeuRegistro'
import { SuaJornada } from './SuaJornada'
import { useDiscografia } from './useDiscografia'
import { useDiscosQueEntraram } from './useDiscosQueEntraram'
import { useFotoDoArtista } from './useFotoDoArtista'

/** Maior tamanho do LP no cabeçalho (DESIGN.md, Cabeçalho em faixa). */
const LARGURA_DO_LP = 356

interface PropsDoCabecalho {
  mbid: string
  artista?: ArtistaConhecido
  /** O que o MusicBrainz respondeu. */
  lido?: ArtistaMB
  /** O MusicBrainz já respondeu: o que falta não vem mais. */
  completo: boolean
  aba: Aba
}

/**
 * Cabeçalho em faixa do DESIGN.md: Voltar, o LP, o nome e as abas; no celular,
 * a foto de ponta a ponta (decisão 0094).
 */
export function CabecalhoDoArtista({
  mbid,
  artista,
  lido,
  completo,
  aba,
}: PropsDoCabecalho) {
  const { wikidata } = useFontesDaBusca()
  const { foto, carregando: buscandoFoto } = useFotoDoArtista(mbid)
  // A do MusicBrainz vem em inglês; sem uma em português, a linha some.
  const lida = useQuery({
    queryKey: ['descricao-do-artista', mbid],
    queryFn: ({ signal }) => wikidata.descricaoDoArtista(mbid, { signal }),
    retry: false,
  })
  const descricao = lida.data?.dado
  const meta = artista ? metaDoArtista(artista.country, artista.type) : ''
  // A mesma consulta da Visão geral e da Discografia: nenhum pedido a mais.
  const discografia = useDiscografia(mbid)
  const discos = discografia.data?.discos
  const estudio = discos?.filter((d) => d.tipo === 'estudio')
  const jornada = useJornada(mbid)
  const registro = useRegistro()
  const nome = artista?.name
  const celular = useCelular()
  const marcado = useState(false)

  useDiscosQueEntraram(mbid, nome, discos)

  // A jornada segue a discografia de agora, em qualquer aba (decisão 0021).
  useEffect(() => {
    if (!discos || nome === undefined) return
    registro.atualizarDiscosDaJornada(mbid, nome, discos).catch(() => {})
  }, [registro, mbid, nome, discos])

  const faixa = jornada && jornada.proximo === null ? 'faixa-completa' : 'faixa'
  const abas = <AbasDoArtista mbid={mbid} atual={aba} />

  if (celular)
    return (
      <section
        aria-labelledby="artista-titulo"
        aria-busy={!artista}
        className={faixa}
      >
        {aba === 'visao-geral' ? (
          <AltoNoCelular
            mbid={mbid}
            artista={artista}
            lido={lido}
            foto={foto}
            buscandoFoto={buscandoFoto}
            linhas={[
              descricao ?? (lida.isPending ? undefined : null),
              meta || (completo ? null : undefined),
              discografia.isPending
                ? undefined
                : estudio && estudio.length > 0
                  ? resumoDosDiscos(estudio)
                  : null,
            ]}
            discos={discos}
            jornada={jornada}
            marcado={marcado}
          />
        ) : (
          <AltoCurto mbid={mbid} artista={artista} lido={lido} />
        )}
        <div className="conteudo mt-1">{abas}</div>
      </section>
    )

  return (
    <section
      aria-labelledby="artista-titulo"
      aria-busy={!artista}
      className={faixa}
    >
      <div
        className={`conteudo grid items-start gap-x-12 gap-y-4 pt-4 ${jornada ? 'min-[1181px]:grid-rows-[auto_auto_auto_1fr] grid-cols-[336px_minmax(0,1fr)_260px] max-[1340px]:grid-cols-[326px_minmax(0,1fr)_240px] max-[1340px]:gap-x-8 max-[1180px]:grid-cols-[336px_minmax(0,1fr)]' : 'grid-cols-[336px_minmax(0,1fr)]'} max-[1000px]:grid-cols-[320px_minmax(0,1fr)] max-[1000px]:gap-x-8 min-[760px]:max-[880px]:has-[[data-duas-linhas]]:grid-cols-[356px_minmax(0,1fr)]`}
      >
        <div className="col-span-full">
          <Voltar />
        </div>
        {/* O LP vai do topo do nome à base das notas (decisões 0049 e 0054). */}
        <div className="row-span-2">
          <FotoComoLP
            nome={artista?.name ?? ''}
            foto={foto}
            largura={LARGURA_DO_LP}
            carregando={!artista || buscandoFoto}
          />
        </div>
        <div className="min-w-0">
          <h1
            id="artista-titulo"
            tabIndex={-1}
            className={`${artista ? 'tipo-display' : 'tipo-display-compacto'} -mt-[0.03em] -ml-[0.03em] break-words outline-none ${artista ? '' : 'text-tinta-suave'}`}
          >
            {artista?.name ?? (
              <>
                <span className="sr-only">Carregando…</span>
                <Esqueleto className="h-[0.9em] w-4/5 max-w-[5em]" />
              </>
            )}
          </h1>
          {lida.isPending && <Esqueleto className="mt-4 h-5 w-4/5 max-w-60" />}
          {descricao && (
            <p className="mt-3 tipo-titulo text-tinta-suave">{descricao}</p>
          )}
          {!meta && !completo && (
            <Esqueleto className="mt-4 h-4 w-2/5 max-w-36" />
          )}
          {meta && <p className="mt-3 text-tinta-suave">{meta}</p>}
          {discografia.isPending && (
            <Esqueleto className="mt-3 h-4 w-3/4 max-w-56" />
          )}
          {estudio && estudio.length > 0 && (
            <p className="mt-1.5 text-tinta-suave">
              {resumoDosDiscos(estudio)}
            </p>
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
        {jornada && (
          <SuaJornada
            mbid={mbid}
            jornada={jornada}
            comEscutar={aba !== 'jornada'}
          />
        )}
        <div
          className={`col-span-full mt-1 ${jornada ? 'min-[1181px]:-mt-3' : ''}`}
        >
          {abas}
        </div>
      </div>
    </section>
  )
}
