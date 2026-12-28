import { useId, useState } from 'react'
import { AvisoDeFalha, SemInternet } from '../../componentes/busca/AvisoDeFalha'
import type { ResultadoDeArtista } from '../../componentes/busca/resultados'
import { useBusca } from '../../componentes/busca/useBusca'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { FotoDoArtista } from '../../componentes/FotoDoArtista'
import { IconeBuscar, IconeFechar, IconeVisto } from '../../componentes/icones'
import { ARTISTAS_PARA_COMECAR } from '../artistasParaComecar'
import type { ArtistaEscolhido } from './estado'

const SUGESTOES = ARTISTAS_PARA_COMECAR as readonly ResultadoDeArtista[]

/** A última tela: buscar e escolher os artistas que interessam. */
export function EscolherArtistas({
  ativa,
  artistas,
  aoAlternar,
}: {
  /** À vista: só então a busca baixa o índice dela. */
  ativa: boolean
  artistas: readonly ArtistaEscolhido[]
  aoAlternar: (artista: ArtistaEscolhido) => void
}) {
  const id = useId()
  const [texto, setTexto] = useState('')
  const busca = useBusca(texto, 'artistas', ativa)
  const buscando = texto.trim() !== ''
  const lista = buscando
    ? busca.resultados.filter((r) => r.aba === 'artistas')
    : SUGESTOES
  const escolhido = (mbid: string) => artistas.some((a) => a.mbid === mbid)

  function escolher(artista: ResultadoDeArtista) {
    aoAlternar(artista)
    // O nome já foi achado: o campo volta vazio para o próximo.
    if (buscando) setTexto('')
  }

  return (
    <div className="escolha">
      <header>
        <h2>Comece as suas jornadas</h2>
        <p>
          Escolha os artistas que te interessam: cada um tem a sua, disco por
          disco.
        </p>
      </header>
      <form
        role="search"
        className="campo-da-busca"
        onSubmit={(evento) => {
          evento.preventDefault()
          const primeiro = buscando ? lista[0] : undefined
          if (primeiro && !escolhido(primeiro.mbid)) escolher(primeiro)
          ;(document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <IconeBuscar className="size-5.5 flex-none" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Buscar um artista"
          aria-label="Buscar um artista"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
        {texto !== '' && (
          <button
            type="button"
            aria-label="Limpar a busca"
            onClick={(evento) => {
              setTexto('')
              evento.currentTarget.form?.querySelector('input')?.focus()
            }}
          >
            <IconeFechar className="size-5" />
          </button>
        )}
      </form>
      {artistas.length > 0 && (
        <ul aria-label="Artistas escolhidos" className="fichas">
          {artistas.map((a) => (
            <li key={a.mbid}>
              <button
                type="button"
                aria-label={`Tirar ${a.nome}`}
                onClick={() => aoAlternar(a)}
              >
                {a.nome}
                <IconeFechar className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="lista">
        <h3 id={id} className="sr-only">
          {buscando ? 'Resultados' : 'Sugestões'}
        </h3>
        <ul aria-labelledby={id} className="grade">
          {lista.map((r) => (
            <li key={r.mbid}>
              <button
                type="button"
                aria-pressed={escolhido(r.mbid)}
                onClick={() => escolher(r)}
              >
                <span className="foto">
                  <FotoDoArtista
                    nome={r.nome}
                    foto={r.foto}
                    largura={220}
                    redondo={false}
                    className="aspect-square w-full"
                  />
                  <IconeVisto className="visto" />
                </span>
                <span className="nome">{r.nome}</span>
                {buscando && r.meta && <span className="meta"> {r.meta}</span>}
              </button>
            </li>
          ))}
        </ul>
        {buscando && <EstadoDaLista busca={busca} vazia={lista.length === 0} />}
      </div>
    </div>
  )
}

function EstadoDaLista({
  busca,
  vazia,
}: {
  busca: ReturnType<typeof useBusca>
  vazia: boolean
}) {
  if (busca.semInternet) return <SemInternet className="mt-4" />
  if (busca.erroRemoto)
    return (
      <AvisoDeFalha
        texto="Não deu para procurar todos os artistas."
        aoTentar={busca.tentarDeNovo}
        className="mt-4"
      />
    )
  if (busca.procurarOutros)
    return (
      <button
        type="button"
        onClick={busca.procurarOutros}
        className={`mt-5 ${BOTAO_SECUNDARIO}`}
      >
        Procurar outros artistas
      </button>
    )
  return (
    <p role="status" className="mt-4 text-tinta-suave">
      {busca.buscandoRemotos
        ? 'Procurando…'
        : vazia
          ? 'Nenhum artista com esse nome.'
          : ''}
    </p>
  )
}
