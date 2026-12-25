// Opinião primeiro (fase-1.md; decisão 0027): quando a crítica de um disco
// pode aparecer. Ouvido libera; antes disso, a revelação guardada do disco ou
// a configuração que libera todos.

import { useLiveQuery } from 'dexie-react-hooks'
import type { BancoDoUsuario } from './banco'
import { useBanco } from './contextoBanco'

const alvoDoDisco = (albumId: string) => `disco:${albumId}`

/** Liberada antes da escuta; undefined enquanto o banco lê. */
export function useCriticaRevelada(albumId: string): boolean | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [revelacao, sempre] = await Promise.all([
      banco.revelacoes.get(alvoDoDisco(albumId)),
      banco.configuracoes.get('sempreMostrarCritica'),
    ])
    return revelacao !== undefined || sempre?.valor === true
  }, [banco, albumId])
}

/**
 * Os discos da lista cuja crítica já pode aparecer: os ouvidos e os revelados;
 * com a configuração ligada, todos. undefined enquanto o banco lê.
 */
export function useDiscosLiberados(
  albumIds: readonly string[],
): ReadonlySet<string> | undefined {
  const banco = useBanco()
  const chave = albumIds.join(' ')
  return useLiveQuery(async () => {
    const ids = chave ? chave.split(' ') : []
    const [ouvidos, revelacoes, sempre] = await Promise.all([
      banco.escutas.where('albumId').anyOf(ids).uniqueKeys(),
      banco.revelacoes.bulkGet(ids.map(alvoDoDisco)),
      banco.configuracoes.get('sempreMostrarCritica'),
    ])
    const comEscuta = new Set(ouvidos)
    return new Set(
      sempre?.valor === true
        ? ids
        : ids.filter((id, i) => comEscuta.has(id) || revelacoes[i]),
    )
  }, [banco, chave])
}

export async function revelarCritica(
  banco: BancoDoUsuario,
  albumId: string,
): Promise<void> {
  await banco.revelacoes.put({
    alvo: alvoDoDisco(albumId),
    criadoEm: new Date().toISOString(),
  })
}

export async function guardarSempreMostrar(
  banco: BancoDoUsuario,
  valor: boolean,
): Promise<void> {
  await banco.configuracoes.put({ chave: 'sempreMostrarCritica', valor })
}

const alvoDoEstudo = (mbid: string) => `estudo-artista:${mbid}`

/** O estudo do artista revelado antes de completar (Fase 4). */
export function useEstudoRevelado(mbid: string): boolean | undefined {
  const banco = useBanco()
  return useLiveQuery(
    async () => (await banco.revelacoes.get(alvoDoEstudo(mbid))) !== undefined,
    [banco, mbid],
  )
}

export async function revelarEstudo(
  banco: BancoDoUsuario,
  mbid: string,
): Promise<void> {
  await banco.revelacoes.put({
    alvo: alvoDoEstudo(mbid),
    criadoEm: new Date().toISOString(),
  })
}
