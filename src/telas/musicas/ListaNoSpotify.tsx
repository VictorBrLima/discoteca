// A lista como playlist no Spotify (Fase 10, docs/fase-10.md): levar uma
// vez, e depois ela se atualiza sozinha (useSpotifyAoAbrir). Só aparece com
// o Spotify conectado.

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeTocar } from '../../componentes/icones'
import type { Lista } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import {
  desligarListaDoSpotify,
  levarListaAoSpotify,
  lerPlaylists,
} from '../../dados/spotify'
import { useDependenciasDoSpotify } from '../../dados/useSpotifyAoAbrir'
import { linkDaPlaylist } from '../../dominio/spotifyFaixas'
import { ErroDoSpotify } from '../../spotify/erros'

/** Os botões, para a fileira da tela da lista. */
export function BotoesDaListaNoSpotify({
  lista,
  aoMudar,
}: {
  lista: Lista
  aoMudar: (mensagem: string) => void
}) {
  const banco = useBanco()
  const deps = useDependenciasDoSpotify()
  const playlist = useLiveQuery(
    async () => (await lerPlaylists(banco))[lista.id] ?? null,
    [banco, lista.id],
  )
  const [levando, setLevando] = useState(false)

  if (!deps || playlist === undefined) return null

  async function levar() {
    if (!deps) return
    setLevando(true)
    aoMudar('Criando a playlist no Spotify…')
    try {
      const { semFaixa } = await levarListaAoSpotify(deps, lista.id)
      aoMudar(
        semFaixa.length === 0
          ? 'A lista está no Spotify, como playlist privada. Ela muda quando a lista mudar.'
          : `A lista está no Spotify, como playlist privada. ${
              semFaixa.length === 1
                ? '1 faixa não está no Spotify.'
                : `${semFaixa.length} faixas não estão no Spotify.`
            }`,
      )
    } catch (erro) {
      aoMudar(
        erro instanceof ErroDoSpotify
          ? erro.message
          : 'Não deu para levar a lista ao Spotify. Tente de novo.',
      )
    } finally {
      setLevando(false)
    }
  }

  async function desligar() {
    await desligarListaDoSpotify(banco, lista.id)
    aoMudar('A lista não muda mais a playlist. Ela continua no Spotify.')
  }

  if (!playlist)
    return (
      <button
        type="button"
        disabled={levando}
        onClick={() => void levar()}
        className={BOTAO_SECUNDARIO}
      >
        Levar ao Spotify
      </button>
    )

  return (
    <>
      <a
        href={linkDaPlaylist(playlist.playlist)}
        target="_blank"
        rel="noreferrer"
        className={BOTAO_SECUNDARIO}
      >
        <IconeTocar className="size-[18px]" />
        Abrir no Spotify
      </a>
      <button
        type="button"
        onClick={() => void desligar()}
        className="inline-flex min-h-11 items-center rounded-md px-3 tipo-rotulo text-tinta-suave transition-colors hover:bg-superficie hover:text-tinta"
      >
        Desligar do Spotify
      </button>
    </>
  )
}
