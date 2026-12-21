// A parte do usuário na camada local da busca (fase-1.md, Busca, "Camada
// local"): discos com escuta, situação, nota ou ♥; artistas com jornada ou
// Quero ouvir; e os resultados abertos antes. As faixas com ♥ entram na F1-15,
// com a aba Músicas (decisão 0025).

import { useLiveQuery } from 'dexie-react-hooks'
import type {
  ArtistaQueroOuvir,
  BuscaAberta,
  Escuta,
  ItemDaBiblioteca,
  Jornada,
} from '../../dados/banco'
import { useBanco } from '../../dados/contextoBanco'
import { normalizar } from '../../dominio/texto'
import type { AlbumDoUsuario, ArtistaDoUsuario, ItensDoUsuario } from './fontes'

export interface RegistrosParaABusca {
  biblioteca: readonly ItemDaBiblioteca[]
  escutas: readonly Escuta[]
  artistas: readonly ArtistaQueroOuvir[]
  jornadas: ReadonlyArray<Pick<Jornada, 'artistaId' | 'nome'>>
  abertas: readonly BuscaAberta[]
}

/**
 * Um item por MBID. Um resultado aberto entra com o que a linha mostrava;
 * um registro, com o retrato de agora, que vence o nome antigo.
 */
export function montarItensDoUsuario(
  registros: RegistrosParaABusca,
): ItensDoUsuario {
  const artistas = new Map<string, ArtistaDoUsuario>()
  const albuns = new Map<string, AlbumDoUsuario>()
  const juntar = <T extends { mbid: string }>(mapa: Map<string, T>, item: T) =>
    mapa.set(item.mbid, { ...mapa.get(item.mbid), ...item })

  for (const { tipo, alvoId, retrato } of registros.abertas) {
    const item = {
      mbid: alvoId,
      nome: retrato.nome,
      nomeSemAcentos: normalizar(retrato.nome),
      meta: retrato.meta,
      ...(retrato.desambiguacao && { desambiguacao: retrato.desambiguacao }),
      ...(retrato.foto && { foto: retrato.foto }),
    }
    if (tipo === 'artista') juntar(artistas, item)
    else if (tipo === 'album') juntar(albuns, item)
  }
  for (const { artistaId, nome } of [
    ...registros.artistas.map((a) => ({ ...a, nome: a.retrato })),
    ...registros.jornadas,
  ])
    juntar(artistas, {
      mbid: artistaId,
      nome,
      nomeSemAcentos: normalizar(nome),
    })
  // Escolher a edição de um disco não é registrá-lo.
  const comRegistro = registros.biblioteca.filter(
    (item) =>
      item.situacao !== undefined ||
      item.favorito !== undefined ||
      item.nota !== undefined,
  )
  for (const { retrato } of [...comRegistro, ...registros.escutas])
    juntar(albuns, {
      mbid: retrato.albumId,
      nome: retrato.titulo,
      nomeSemAcentos: normalizar(retrato.titulo),
      artista: retrato.artista,
      artistaMbid: retrato.artistaId,
      ano: retrato.ano,
      // O ano e o artista do retrato valem mais que a linha guardada.
      meta: undefined,
    })

  return { artistas: [...artistas.values()], albuns: [...albuns.values()] }
}

const SEM_ITENS: ItensDoUsuario = { artistas: [], albuns: [] }

/** Os itens do usuário, ao vivo; vazios enquanto o banco lê. */
export function useItensDoUsuario(): ItensDoUsuario {
  const banco = useBanco()
  return useLiveQuery(
    async () =>
      montarItensDoUsuario({
        biblioteca: await banco.biblioteca.toArray(),
        escutas: await banco.escutas.toArray(),
        artistas: await banco.artistasQueroOuvir.toArray(),
        jornadas: await banco.jornadas.toArray(),
        // O mais recente primeiro.
        abertas: await banco.buscasAbertas
          .orderBy('criadoEm')
          .reverse()
          .toArray(),
      }),
    [banco],
    SEM_ITENS,
  )
}
