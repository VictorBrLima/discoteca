// A Biblioteca, ao vivo (decisão 0026): os discos do usuário e a escolha
// entre grade e lista, lidos juntos para a tela não abrir em uma e pular para
// a outra. E a fileira Quero ouvir do Início.

import { useLiveQuery } from 'dexie-react-hooks'
import {
  discosDaBiblioteca,
  queroOuvir,
  type DiscoDaBiblioteca,
  type ItemQueroOuvir,
} from '../dominio/biblioteca'
import type { BancoDoUsuario } from './banco'
import { useBanco } from './contextoBanco'

export type VisaoDaBiblioteca = 'grade' | 'lista'

export interface BibliotecaDoUsuario {
  discos: DiscoDaBiblioteca[]
  visao: VisaoDaBiblioteca
}

/** undefined enquanto o banco lê. */
export function useBiblioteca(): BibliotecaDoUsuario | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [itens, escutas, visao] = await Promise.all([
      banco.biblioteca.toArray(),
      banco.escutas.toArray(),
      banco.configuracoes.get('visaoDaBiblioteca'),
    ])
    return {
      discos: discosDaBiblioteca(itens, escutas),
      visao: visao?.valor === 'lista' ? 'lista' : 'grade',
    }
  }, [banco])
}

/** A fileira do Início, ao vivo; undefined enquanto o banco lê. */
export function useQueroOuvir(): ItemQueroOuvir[] | undefined {
  const banco = useBanco()
  return useLiveQuery(async () => {
    const [itens, escutas, artistas] = await Promise.all([
      banco.biblioteca.toArray(),
      banco.escutas.toArray(),
      banco.artistasQueroOuvir.toArray(),
    ])
    return queroOuvir(itens, escutas, artistas)
  }, [banco])
}

export async function guardarVisao(
  banco: BancoDoUsuario,
  valor: VisaoDaBiblioteca,
): Promise<void> {
  await banco.configuracoes.put({ chave: 'visaoDaBiblioteca', valor })
}
