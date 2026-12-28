// Uma rodada da função atualizar-catalogo (decisão 0077): esvazia a fila até o
// tempo acabar. Os pacotes vão um por vez, por causa do limite de um pedido por
// segundo do MusicBrainz; as capas vêm de outro servidor e andam ao lado.

import { ErroApi, type Fonte } from '../../src/api/erros'
import { Fila } from '../../src/api/fila'
import {
  acharCapa,
  montarAlbum,
  montarArtista,
  type Fontes,
  type PacoteMontado,
} from '../../src/api/pacote'

export interface ItemDaFila {
  tipo: 'artista' | 'album' | 'capa'
  id: string
  prioridade: number
}

/** O banco, pelas funções que só o servidor pode chamar (catalogo.sql). */
export interface BancoDoCatalogo {
  pegar(tipos: ItemDaFila['tipo'][]): Promise<ItemDaFila | null>
  guardar(item: ItemDaFila, pacote: PacoteMontado): Promise<void>
  guardarCapa(album: string, caminho: string | null): Promise<void>
  /** `desistir`: a fonte diz que não existe; não adianta insistir logo. */
  falhou(item: ItemDaFila, desistir: boolean): Promise<void>
}

export interface Resumo {
  artistas: number
  albuns: number
  capas: number
  falhas: number
}

/** O limite das fontes é de um por segundo; a folga cobre o relógio. */
const INTERVALO_MS = 1100
const CAPAS_AO_MESMO_TEMPO = 3

export function filasDasFontes(): Partial<Record<Fonte, Fila>> {
  return {
    MusicBrainz: new Fila(INTERVALO_MS),
    ListenBrainz: new Fila(INTERVALO_MS),
    Wikidata: new Fila(INTERVALO_MS),
  }
}

const naoExiste = (erro: unknown) =>
  erro instanceof ErroApi && (erro.status === 404 || erro.status === 400)

export async function rodada(
  banco: BancoDoCatalogo,
  fontes: Fontes,
  /** Depois disto nada novo começa; o que está em andamento termina. */
  acabou: () => boolean,
): Promise<Resumo> {
  const resumo: Resumo = { artistas: 0, albuns: 0, capas: 0, falhas: 0 }

  async function esvaziar(tipos: ItemDaFila['tipo'][]) {
    while (!acabou()) {
      const item = await banco.pegar(tipos)
      if (!item) return
      try {
        if (item.tipo === 'capa') {
          await banco.guardarCapa(
            item.id,
            await acharCapa(item.id, fontes.signal),
          )
          resumo.capas++
        } else if (item.tipo === 'artista') {
          await banco.guardar(item, await montarArtista(item.id, fontes))
          resumo.artistas++
        } else {
          await banco.guardar(item, await montarAlbum(item.id, fontes))
          resumo.albuns++
        }
      } catch (erro) {
        resumo.falhas++
        await banco.falhou(item, naoExiste(erro))
      }
    }
  }

  await Promise.all([
    esvaziar(['artista', 'album']),
    ...Array.from({ length: CAPAS_AO_MESMO_TEMPO }, () => esvaziar(['capa'])),
  ])
  return resumo
}
