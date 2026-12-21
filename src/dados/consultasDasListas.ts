// As coleções de faixas do usuário, ao vivo (decisão 0025): as listas e
// todas as favoritas.

import { useLiveQuery } from 'dexie-react-hooks'
import { listasEmOrdem } from '../dominio/colecoes'
import type { Favorita, ItemDeLista, Lista } from './banco'
import { useBanco } from './contextoBanco'

export interface ListasDoUsuario {
  /** Em ordem alfabética. */
  listas: Lista[]
  /** Os itens de todas as listas. */
  itens: ItemDeLista[]
}

/** undefined enquanto o banco lê. */
export function useListasDoUsuario(): ListasDoUsuario | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [listas, itens] = await Promise.all([
      banco.listas.toArray(),
      banco.itensLista.toArray(),
    ])
    return { listas: listasEmOrdem(listas), itens }
  }, [banco])
}

/** Todos os ♥ de faixa; undefined enquanto o banco lê. */
export function useFavoritas(): Favorita[] | undefined {
  const banco = useBanco()
  return useLiveQuery(() => banco.favoritas.toArray(), [banco])
}
