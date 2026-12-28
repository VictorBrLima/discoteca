import { useLiveQuery } from 'dexie-react-hooks'
import type { BuscaAberta } from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { chaveDaMusica } from '../../dominio/musicas'
import type { ResultadoDaBusca } from './resultados'

const LIMITE = 8

/** O resultado aberto antes, como a linha o mostrava. */
export function resultadoGuardado({
  tipo,
  alvoId,
  retrato,
}: BuscaAberta): ResultadoDaBusca | null {
  const { nome, meta, desambiguacao, foto } = retrato
  const { artistaId, albumId, edicaoId } = retrato
  if (tipo === 'artista')
    return { aba: 'artistas', mbid: alvoId, nome, meta, desambiguacao, foto }
  if (tipo === 'album') return { aba: 'albuns', mbid: alvoId, nome, meta }
  if (!artistaId || !albumId || !edicaoId) return null
  return {
    aba: 'musicas',
    mbid: alvoId,
    nome,
    meta,
    chave: chaveDaMusica({ nome, artistaMbid: artistaId }),
    artistaMbid: artistaId,
    albumMbid: albumId,
    edicaoMbid: edicaoId,
  }
}

/**
 * Os últimos resultados abertos, o mais recente primeiro; undefined enquanto o
 * banco não responde.
 */
export function useBuscasRecentes(): ResultadoDaBusca[] | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const abertas = await banco.buscasAbertas
      .orderBy('criadoEm')
      .reverse()
      .limit(LIMITE)
      .toArray()
    return abertas.flatMap((aberta) => resultadoGuardado(aberta) ?? [])
  }, [banco])
}
