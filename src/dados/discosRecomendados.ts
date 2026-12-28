// O disco de cada artista recomendado (decisão 0076): os álbuns vêm do
// Wikidata, todos os artistas num pedido, e o mais ouvido no ListenBrainz é o
// escolhido.

import type { ListenBrainz } from '../api/listenbrainz'
import type { DiscoConhecido, Wikidata } from '../api/wikidata'
import { maisOuvido } from '../dominio/inicio'

/** Quantos discos de cada artista concorrem, do mais ao menos conhecido. */
const CONCORRENTES = 8
/** Quanto se espera pelas escutas antes de ficar com o mais conhecido. */
const ESPERA_MS = 2000

/**
 * O disco de cada artista, por MBID; quem não tem álbum fica de fora. Sem as
 * escutas, por falha ou demora, vale o que tem artigo em mais Wikipedias.
 */
export async function discosRecomendados(
  artistas: readonly string[],
  {
    wikidata,
    listenbrainz,
  }: { wikidata: Wikidata; listenbrainz: ListenBrainz },
  { signal, esperaMs = ESPERA_MS }: { signal?: AbortSignal; esperaMs?: number },
): Promise<Map<string, DiscoConhecido>> {
  const { dado } = await wikidata.discosDosArtistas(artistas, { signal })
  const porArtista = [...dado].map(
    ([id, discos]) => [id, discos.slice(0, CONCORRENTES)] as const,
  )
  const ids = porArtista.flatMap(([, discos]) => discos.map((d) => d.id))
  if (ids.length === 0) return new Map()

  let relogio: ReturnType<typeof setTimeout> | undefined
  const escutas = await Promise.race([
    // Sem o signal: quem demora termina e fica no cache para a próxima vez.
    listenbrainz.escutasDosAlbuns(ids).then(
      (r) => r.dado,
      () => new Map<string, number>(),
    ),
    new Promise<Map<string, number>>((pronto) => {
      relogio = setTimeout(() => pronto(new Map()), esperaMs)
    }),
  ])
  clearTimeout(relogio)
  return new Map(
    porArtista.flatMap(([id, discos]) => {
      const disco = maisOuvido(discos, escutas)
      return disco ? [[id, disco]] : []
    }),
  )
}
