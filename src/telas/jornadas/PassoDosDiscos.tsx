// O passo 2 de criar uma jornada (decisão 0089): os discos vêm da busca, da
// Biblioteca, do Quero ouvir ou de uma lista da pessoa.

import { useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
import { Capa } from '../../componentes/Capa'
import { Chip, LINHA_DE_CHIPS } from '../../componentes/Chip'
import { useFontesDaBusca } from '../../componentes/busca/fontes'
import { TentarDeNovo } from '../../componentes/busca/BotaoDaBusca'
import { useBusca } from '../../componentes/busca/useBusca'
import { BOTAO_SECUNDARIO, CAMPO } from '../../componentes/estilos'
import { IconeMais, IconeVisto } from '../../componentes/icones'
import { consultaDoAlbum } from '../../componentes/useConhecido'
import type { RetratoDeAlbum } from '../../dados/banco'
import { useBiblioteca } from '../../dados/consultasDaBiblioteca'
import { useListasDoUsuario } from '../../dados/consultasDasListas'
import { compararNomes } from '../../dominio/texto'
import { retratoDoAlbum } from '../album/retratoDoAlbum'

/** Quantos discos cada fonte mostra por vez. */
const POR_VEZ = 30
const RESULTADOS = 12

type Fonte = 'biblioteca' | 'quero-ouvir' | 'lista' | 'na-jornada'

const FONTE_VAZIA: Record<Fonte, string> = {
  biblioteca: 'Sua Biblioteca ainda está vazia. Busque um disco pelo nome.',
  'quero-ouvir': 'Nenhum disco em Quero ouvir. Busque um pelo nome.',
  lista: 'Esta lista ainda não tem discos.',
  'na-jornada': 'Nenhum disco na jornada ainda.',
}

export function PassoDosDiscos({
  discos,
  aoAlternar,
}: {
  /** Os que já estão na jornada. */
  discos: readonly RetratoDeAlbum[]
  aoAlternar: (disco: RetratoDeAlbum) => void
}) {
  const id = useId()
  const resultados = useRef<HTMLUListElement>(null)
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const biblioteca = useBiblioteca()
  const listas = useListasDoUsuario()?.deDiscos ?? []
  const [texto, setTexto] = useState('')
  const [fonte, setFonte] = useState<Fonte>('biblioteca')
  const [listaEscolhida, setListaEscolhida] = useState<string>()
  const [mostrar, setMostrar] = useState(POR_VEZ)
  // Os que estavam nela ao abrir o filtro: tirar um não some com a linha.
  const [naJornada, setNaJornada] = useState<readonly RetratoDeAlbum[]>([])
  const [abrindo, setAbrindo] = useState<string>()
  const [erro, setErro] = useState('')
  const busca = useBusca(texto, 'albuns', true)

  if (!biblioteca) return null
  const buscando = texto.trim() !== ''
  const postos = new Set(discos.map((d) => d.albumId))
  const lista = listas.find((l) => l.id === listaEscolhida) ?? listas[0]
  const daBiblioteca = biblioteca.discos
    .map((d) => d.retrato)
    .sort(
      (a, b) =>
        compararNomes(a.artista, b.artista) || (a.ano ?? 0) - (b.ano ?? 0),
    )
  const deCadaFonte: Record<Fonte, readonly RetratoDeAlbum[]> = {
    biblioteca: daBiblioteca,
    'quero-ouvir': biblioteca.discos
      .filter((d) => d.situacao === 'quero-ouvir')
      .map((d) => d.retrato),
    lista: lista?.discos ?? [],
    'na-jornada': naJornada,
  }
  const daFonte = deCadaFonte[fonte]
  const achados = busca.resultados
    .filter((r) => r.aba === 'albuns')
    .slice(0, RESULTADOS)
  const linhas = buscando
    ? achados.map((r) => ({
        id: r.mbid,
        titulo: r.nome,
        detalhe: r.meta ?? '',
        retrato: undefined,
      }))
    : daFonte.slice(0, mostrar).map((d) => ({
        id: d.albumId,
        titulo: d.titulo,
        detalhe: [d.artista, d.ano].filter((p) => p !== null).join(' · '),
        retrato: d,
      }))

  function escolherFonte(nova: Fonte) {
    setFonte(nova)
    setMostrar(POR_VEZ)
    setNaJornada(discos)
  }

  /** De um resultado da busca falta o artista, que vem da página do álbum. */
  async function alternar(albumId: string, retrato?: RetratoDeAlbum) {
    if (abrindo !== undefined) return
    setErro('')
    const conhecido =
      retrato ??
      discos.find((d) => d.albumId === albumId) ??
      daBiblioteca.find((d) => d.albumId === albumId)
    if (conhecido) {
      aoAlternar(conhecido)
      return
    }
    setAbrindo(albumId)
    try {
      const { dado } = await consultas.fetchQuery(
        consultaDoAlbum(musicbrainz, albumId),
      )
      aoAlternar(retratoDoAlbum(albumId, dado))
    } catch {
      setErro('Não deu para pôr este disco agora. Tente de novo.')
    } finally {
      setAbrindo(undefined)
    }
  }

  const situacao =
    erro ||
    (linhas.length > 0
      ? ''
      : !buscando
        ? FONTE_VAZIA[fonte]
        : busca.buscandoRemotos
          ? 'Buscando…'
          : busca.erroRemoto
            ? 'A Discoteca não conseguiu buscar agora.'
            : 'Nenhum disco com esse nome.')

  return (
    <div>
      <label htmlFor={`${id}-campo`} className="block font-semibold">
        Nome do disco ou do artista
      </label>
      <input
        id={`${id}-campo`}
        type="search"
        autoComplete="off"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className={`mt-1.5 ${CAMPO}`}
      />
      {!buscando && (
        <div
          role="group"
          aria-label="De onde escolher"
          className={`mt-4 ${LINHA_DE_CHIPS}`}
        >
          <Chip
            nome="Biblioteca"
            marcado={fonte === 'biblioteca'}
            aoTocar={() => escolherFonte('biblioteca')}
          />
          <Chip
            nome="Quero ouvir"
            marcado={fonte === 'quero-ouvir'}
            aoTocar={() => escolherFonte('quero-ouvir')}
          />
          {listas.length > 0 && (
            <Chip
              nome="Uma lista minha"
              marcado={fonte === 'lista'}
              aoTocar={() => escolherFonte('lista')}
            />
          )}
          {/* Um disco que veio da busca só se acha de novo aqui. */}
          <Chip
            nome="Na jornada"
            quantos={discos.length}
            marcado={fonte === 'na-jornada'}
            aoTocar={() => escolherFonte('na-jornada')}
          />
        </div>
      )}
      {!buscando && fonte === 'lista' && listas.length > 1 && (
        <label className="mt-4 block font-semibold">
          Qual lista
          <select
            value={lista?.id}
            onChange={(e) => {
              setListaEscolhida(e.target.value)
              setMostrar(POR_VEZ)
            }}
            className={`mt-1.5 ${CAMPO}`}
          >
            {listas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <p
        role="status"
        className={`mt-4 empty:hidden ${erro ? 'font-semibold text-erro' : 'text-tinta-suave'}`}
      >
        {situacao}
      </p>
      {buscando &&
        linhas.length === 0 &&
        !busca.buscandoRemotos &&
        busca.erroRemoto && (
          <TentarDeNovo aoTocar={busca.tentarDeNovo} className="mt-3" />
        )}
      {linhas.length > 0 && (
        <ul
          ref={resultados}
          aria-label={buscando ? 'Discos encontrados' : 'Discos para escolher'}
          className="mt-4 border-y border-linha"
        >
          {linhas.map((linha) => {
            const posto = postos.has(linha.id)
            return (
              <li
                key={linha.id}
                className="flex items-center gap-3 border-linha py-2.5 not-first:border-t"
              >
                <Capa
                  titulo={linha.titulo}
                  releaseGroup={linha.id}
                  className="size-14 flex-none"
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 leading-snug font-semibold break-words">
                    {linha.titulo}
                  </span>{' '}
                  <span className="line-clamp-2 text-sm break-words text-tinta-suave">
                    {linha.detalhe}
                  </span>
                </span>
                <button
                  type="button"
                  aria-pressed={posto}
                  aria-label={`${linha.titulo} na jornada`}
                  aria-busy={abrindo === linha.id}
                  // Desligado de verdade, o botão perderia o foco.
                  aria-disabled={abrindo !== undefined}
                  onClick={() => void alternar(linha.id, linha.retrato)}
                  className={
                    posto
                      ? 'inline-flex min-h-11 flex-none items-center gap-2 px-1 tipo-rotulo text-tinta-suave transition-colors hover:text-tinta aria-disabled:cursor-wait'
                      : `flex-none aria-disabled:cursor-wait ${BOTAO_SECUNDARIO}`
                  }
                >
                  {posto ? (
                    <IconeVisto className="size-[18px]" />
                  ) : (
                    <IconeMais className="size-[18px]" />
                  )}
                  {abrindo === linha.id
                    ? 'Pondo…'
                    : posto
                      ? 'Na jornada'
                      : 'Pôr'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {!buscando && daFonte.length > mostrar && (
        <button
          type="button"
          onClick={() => {
            // O foco vai ao primeiro dos novos: o botão pode sumir.
            const primeiro = mostrar
            setMostrar(mostrar + POR_VEZ)
            requestAnimationFrame(() =>
              resultados.current?.children[primeiro]
                ?.querySelector('button')
                ?.focus(),
            )
          }}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          Mostrar mais discos
        </button>
      )}
    </div>
  )
}
