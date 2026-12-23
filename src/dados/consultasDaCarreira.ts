// Leitura do que a jornada completa devolve (Fase 4, docs/fase-4.md): as
// notas e escutas dos discos ouvidos, a ordem salva do ranking, as faixas ♥
// do artista e a lista Melhores de, se já existe. Tudo do banco, sem rede.

import { useLiveQuery } from 'dexie-react-hooks'
import type { DiscoDoRanking } from '../dominio/carreira'
import { faixasDosMelhores } from '../dominio/carreira'
import type { DiscoDaDiscografia } from '../dominio/jornada'
import type { Favorita, Lista } from './banco'
import { useBanco } from './contextoBanco'

export interface FimDaJornada {
  discos: DiscoDoRanking[]
  /** A ordem que o usuário salvou; undefined segue as notas. */
  salva: string[] | undefined
  /** As faixas ♥ do artista, na ordem da lista Melhores de. */
  favoritas: Favorita[]
  /** A lista com o nome da Melhores de, se já existe. */
  lista: Lista | undefined
}

/** Ao vivo: undefined enquanto o banco lê. */
export function useFimDaJornada(
  artistaId: string,
  ouvidos: readonly DiscoDaDiscografia[],
  nomeDaLista: string,
): FimDaJornada | undefined {
  const banco = useBanco()
  const ids = ouvidos.map((d) => d.id)
  const chave = ids.join(',')
  return useLiveQuery(async () => {
    const [itens, escutas, ranking, favoritas, lista] = await Promise.all([
      banco.biblioteca.bulkGet(ids),
      banco.escutas.where('albumId').anyOf(ids).toArray(),
      banco.rankings.get(artistaId),
      banco.favoritas.toArray(),
      banco.listas.filter((l) => l.nome === nomeDaLista).first(),
    ])
    const quantas = new Map<string, number>()
    for (const e of escutas)
      quantas.set(e.albumId, (quantas.get(e.albumId) ?? 0) + 1)
    return {
      discos: ouvidos.map((d, i) => ({
        id: d.id,
        titulo: d.titulo,
        data: d.data ?? null,
        nota: itens[i]?.nota,
        escutas: quantas.get(d.id) ?? 0,
      })),
      salva: ranking?.ordem,
      favoritas: faixasDosMelhores(favoritas, artistaId),
      lista,
    }
    // A lista de ids muda de identidade a cada leitura da jornada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banco, artistaId, chave, nomeDaLista])
}
