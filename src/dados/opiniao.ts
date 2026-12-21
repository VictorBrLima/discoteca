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
