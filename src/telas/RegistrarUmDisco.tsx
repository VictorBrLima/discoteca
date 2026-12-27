import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState } from 'react'
import { Capa } from '../componentes/Capa'
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from '../componentes/estilos'
import { IconeMais } from '../componentes/icones'
import {
  RegistrarEscuta,
  type EscutaAberta,
} from '../componentes/RegistrarEscuta'
import { useFontesDaBusca } from '../componentes/busca/fontes'
import { useBusca } from '../componentes/busca/useBusca'
import type { Escuta } from '../dados/banco'
import { retratoDoAlbum } from './album/retratoDoAlbum'

/** Quantos álbuns a lista do diálogo mostra. */
const RESULTADOS = 8

/**
 * O botão do topo da coluna do Início (F1-16, decisão 0032). No celular ele
 * fica no alto da coluna principal: as duas posições abrem o mesmo diálogo.
 */
export function BotaoRegistrarUmaEscuta({
  aoTocar,
  primario,
}: {
  aoTocar: () => void
  /** Falso com o Ouvir no Spotify das jornadas à vista: um amarelo por tela. */
  primario: boolean
}) {
  return (
    <button
      type="button"
      onClick={aoTocar}
      className={`${primario ? BOTAO_PRIMARIO : BOTAO_SECUNDARIO} min-h-12 w-full justify-center`}
    >
      <IconeMais className="size-5" />
      Registrar escuta
    </button>
  )
}

/**
 * Acha o álbum pelo nome e abre o registro de escuta, sem sair do Início.
 * Fica fora das duas posições do botão, que o CSS esconde conforme a largura.
 */
export function RegistrarUmDisco({
  escutas,
  buscando,
  aoFecharABusca,
}: {
  escutas: readonly Escuta[]
  buscando: boolean
  aoFecharABusca: () => void
}) {
  const [aberta, setAberta] = useState<EscutaAberta>()
  return (
    <>
      {buscando && (
        <EscolherDisco
          aoFechar={aoFecharABusca}
          aoEscolher={(retrato) => {
            aoFecharABusca()
            setAberta({
              modo: escutas.some((e) => e.albumId === retrato.albumId)
                ? 'reescuta'
                : 'registrar',
              retrato,
            })
          }}
        />
      )}
      {aberta && (
        <RegistrarEscuta
          aberto={aberta}
          aoFechar={() => setAberta(undefined)}
        />
      )}
    </>
  )
}

function EscolherDisco({
  aoFechar,
  aoEscolher,
}: {
  aoFechar: () => void
  aoEscolher: (retrato: EscutaAberta['retrato']) => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [texto, setTexto] = useState('')
  const [abrindo, setAbrindo] = useState<string>()
  const [erro, setErro] = useState<string>()
  const { musicbrainz } = useFontesDaBusca()
  const consultas = useQueryClient()
  const { resultados, buscandoRemotos, erroRemoto } = useBusca(
    texto,
    'albuns',
    true,
  )
  const albuns = resultados
    .filter((r) => r.aba === 'albuns')
    .slice(0, RESULTADOS)

  // Montado = aberto, como o diálogo de escuta.
  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  /** O retrato precisa do artista: vem do álbum, que a página também usa. */
  async function escolher(albumId: string) {
    setAbrindo(albumId)
    setErro(undefined)
    try {
      const { dado } = await consultas.fetchQuery({
        queryKey: ['album', albumId],
        queryFn: ({ signal }) => musicbrainz.album(albumId, { signal }),
        staleTime: Infinity,
      })
      aoEscolher(retratoDoAlbum(albumId, dado))
    } catch {
      setErro('Não deu para abrir este disco agora. Tente de novo.')
      setAbrindo(undefined)
    }
  }

  const situacao = !texto.trim()
    ? 'Digite o nome do disco. O artista junto ajuda a achar.'
    : albuns.length === 0
      ? buscandoRemotos
        ? 'Buscando…'
        : erroRemoto
          ? 'A Discoteca não conseguiu buscar agora. Tente de novo.'
          : 'Nenhum disco com esse nome.'
      : undefined

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className="m-auto w-[min(560px,calc(100vw-32px))] rounded-md border border-linha bg-superficie p-6 text-tinta shadow-dialogo backdrop:bg-[rgb(10_9_7/0.6)]"
    >
      <h2 id={`${id}-titulo`} className="tipo-titulo">
        Registrar escuta
      </h2>
      <label htmlFor={`${id}-campo`} className="mt-5 block font-semibold">
        Qual disco você ouviu?
      </label>
      <input
        id={`${id}-campo`}
        type="search"
        autoComplete="off"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-md border border-contorno bg-fundo px-3 text-tinta focus:border-destaque focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque"
      />
      <p role="status" className="mt-3 min-h-6 text-sm text-tinta-suave">
        {erro ?? situacao}
      </p>
      {albuns.length > 0 && (
        <ul className="-mx-2 mt-1 max-h-[min(420px,50vh)] overflow-y-auto">
          {albuns.map((album) => (
            <li key={album.mbid}>
              <button
                type="button"
                disabled={abrindo !== undefined}
                aria-busy={abrindo === album.mbid}
                onClick={() => escolher(album.mbid)}
                className="flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-superficie-elevada disabled:cursor-wait"
              >
                <Capa
                  titulo={album.nome}
                  releaseGroup={album.mbid}
                  className="size-11 flex-none"
                />
                <span className="min-w-0">
                  <span className="block font-semibold break-words">
                    {album.nome}
                  </span>
                  <span className="block text-sm break-words text-tinta-suave">
                    {abrindo === album.mbid ? 'Abrindo…' : album.meta}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={() => dialogo.current?.close()}
          className="inline-flex min-h-11 items-center rounded-md border border-contorno px-4 font-semibold transition-colors hover:border-tinta"
        >
          Cancelar
        </button>
      </div>
    </dialog>
  )
}
