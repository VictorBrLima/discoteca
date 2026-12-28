// As coleções do usuário, ao vivo (decisão 0025): as listas e
// todas as favoritas.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  ehDeDiscos,
  listasEmOrdem,
  type ListaDeDiscos,
} from '../dominio/colecoes'
import type { Favorita, ItemDeLista, Lista } from './banco'
import { useBanco } from './contextoBanco'

export interface ListasDoUsuario {
  /** As de faixas, em ordem alfabética. */
  listas: Lista[]
  /** As de discos (decisão 0065), em ordem alfabética. */
  deDiscos: ListaDeDiscos[]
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
    const emOrdem = listasEmOrdem(listas)
    return {
      listas: emOrdem.filter((l) => !ehDeDiscos(l)),
      deDiscos: emOrdem.filter(ehDeDiscos),
      itens,
    }
  }, [banco])
}

/** Todos os ♥ de faixa; undefined enquanto o banco lê. */
export function useFavoritas(): Favorita[] | undefined {
  const banco = useBanco()
  return useLiveQuery(() => banco.favoritas.toArray(), [banco])
}
