// O MusicBrainz, completado pela Apple (decisão 0079). Quem tem discos no
// MusicBrainz não muda em nada; quem não tem nenhum recebe os da loja, na
// mesma forma. As telas falam só com isto.

import {
  edicaoDaLoja,
  ehDaLoja,
  grupoDaLoja,
  numeroNaLoja,
} from '../dominio/loja'
import { normalizar } from '../dominio/texto'
import type { Apple } from './apple'
import { ErroApi } from './erros'
import type { ArtistaMB, MusicBrainz } from './musicbrainz'

/**
 * Quem já está guardado responde antes disto, e a loja nem é consultada: ela
 * aceita poucos pedidos por minuto.
 */
const VANTAGEM_MS = 1500
/** Quantos artistas de mesmo nome se conferem, num disco aberto pelo link. */
const HOMONIMOS = 3

export function comLoja(
  musicbrainz: MusicBrainz,
  apple: Apple,
  vantagemMs = VANTAGEM_MS,
): MusicBrainz {
  /**
   * De quem é um disco da loja aberto pelo endereço, sem passar pelo artista:
   * o de mesmo nome que não tem discos no MusicBrainz.
   */
  async function acharArtista(
    nome: string,
    signal?: AbortSignal,
  ): Promise<Pick<ArtistaMB, 'id' | 'name'> | undefined> {
    const { dado } = await musicbrainz.buscarArtistas(nome, { signal })
    const iguais = dado.filter((a) => normalizar(a.name) === normalizar(nome))
    if (iguais.length < 2) return iguais[0]
    for (const artista of iguais.slice(0, HOMONIMOS)) {
      const r = await musicbrainz.discografia(artista.id, { signal })
      if (r.dado.grupos.length === 0) return artista
    }
    return undefined
  }

  return {
    ...musicbrainz,

    async discografia(mbid, opcoes = {}) {
      const { artista, ...doPedido } = opcoes
      const { signal } = doPedido
      const controle = new AbortController()
      const parar = () => controle.abort(signal?.reason)
      signal?.addEventListener('abort', parar)
      let daLoja: ReturnType<Apple['discografia']> | undefined
      const pedirALoja = () => {
        daLoja ??= (async () => {
          const quem = artista
            ? await artista()
            : (await musicbrainz.artista(mbid, { signal: controle.signal }))
                .dado
          controle.signal.throwIfAborted()
          return apple.discografia(quem, { signal: controle.signal })
        })()
        // Quem espera a resposta trata a falha; sem ninguém, ela não importa.
        daLoja.catch(() => {})
        return daLoja
      }
      const relogio = setTimeout(pedirALoja, vantagemMs)
      try {
        const r = await musicbrainz.discografia(mbid, doPedido)
        if (r.dado.grupos.length > 0) {
          controle.abort()
          return r
        }
        const achados = await pedirALoja()
        if (!achados) return r
        const grupos = achados.discos.map(grupoDaLoja)
        return {
          ...r,
          dado: { grupos, total: grupos.length, daLoja: achados.pagina },
        }
      } catch (erro) {
        controle.abort()
        throw erro
      } finally {
        clearTimeout(relogio)
        signal?.removeEventListener('abort', parar)
      }
    },

    async album(id, opcoes = {}) {
      if (!ehDaLoja(id)) return musicbrainz.album(id, opcoes)
      const r = await apple.disco(id, opcoes)
      const { disco } = r.dado
      const artista =
        (await apple.artistaDe(id)) ??
        (await acharArtista(
          (await apple.nomeDoPerfil(disco.artistaNumero, opcoes)) ??
            disco.artista,
          opcoes.signal,
        ))
      // Sem 404: quem já tem o disco guardado abre a página pelo que guardou.
      if (!artista) throw new ErroApi('fora', 'Apple Music')
      await apple.guardar(id, {
        artista: { id: artista.id, name: artista.name },
        capa: disco.capa ?? null,
      })
      const grupo = grupoDaLoja(disco)
      return {
        ...r,
        dado: {
          ...grupo,
          'first-release-date': disco.data,
          disambiguation: undefined,
          'artist-credit': [
            {
              name: artista.name,
              artist: { id: artista.id, name: artista.name },
            },
          ],
        },
      }
    },

    async edicoes(id, opcoes = {}) {
      if (!ehDaLoja(id)) return musicbrainz.edicoes(id, opcoes)
      const r = await apple.disco(id, opcoes)
      return { ...r, dado: [edicaoDaLoja(r.dado.disco)] }
    },

    async faixas(edicao, opcoes = {}) {
      if (numeroNaLoja('edicao', edicao) === null)
        return musicbrainz.faixas(edicao, opcoes)
      const r = await apple.disco(edicao, opcoes)
      return { ...r, dado: r.dado.faixas }
    },

    async notaDoPublico(id, opcoes = {}) {
      return ehDaLoja(id)
        ? { dado: null, vencido: false }
        : musicbrainz.notaDoPublico(id, opcoes)
    },

    async isrcs(gravacao, opcoes = {}) {
      return numeroNaLoja('faixa', gravacao) === null
        ? musicbrainz.isrcs(gravacao, opcoes)
        : { dado: [], vencido: false }
    },
  }
}
