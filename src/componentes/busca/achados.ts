// Um achado de qualquer tipo, para a lista misturada das sugestões e a página
// de resultados (decisão 0103).

import type { Achado } from '../../dominio/relevancia'
import { juntar } from '../metaDoArtista'
import { DISCOS_DAS_TRILHAS, type ColecaoDaBusca } from './colecoes'
import {
  descricaoDoResultado,
  enderecoDoResultado,
  metadadoDoResultado,
  type ResultadoDaBusca,
} from './resultados'

export type AchadoDaBusca = ResultadoDaBusca | ColecaoDaBusca

const NOME_DO_TIPO: Record<AchadoDaBusca['aba'], string> = {
  artistas: 'Artista',
  albuns: 'Disco',
  musicas: 'Música',
  trilhas: 'Trilha da Discoteca',
  jornadas: 'Jornada',
  listas: 'Lista',
  pessoas: 'Pessoa',
}

export const ehColecao = (achado: AchadoDaBusca): achado is ColecaoDaBusca =>
  'endereco' in achado

export const chaveDoAchado = ({ aba, mbid }: AchadoDaBusca) => `${aba}/${mbid}`

export const enderecoDoAchado = (achado: AchadoDaBusca): string =>
  ehColecao(achado) ? achado.endereco : enderecoDoResultado(achado)

/** "Disco • 2019 • Emicida": numa lista misturada, o tipo vem antes. */
export function linhaComTipo(achado: AchadoDaBusca): string {
  const meta = ehColecao(achado) ? achado.meta : metadadoDoResultado(achado)
  return juntar([
    // "Jornada de Bia" já diz o tipo.
    meta.startsWith('Jornada de ') ? '' : NOME_DO_TIPO[achado.aba],
    // "Artista • Brasil • Artista solo" diria duas vezes a mesma coisa.
    ...meta.split(' • ').filter((parte) => parte && parte !== 'Artista solo'),
  ])
}

export function nomeComTipo(achado: AchadoDaBusca): string {
  const descricao = ehColecao(achado) ? undefined : descricaoDoResultado(achado)
  return [achado.nome, descricao, linhaComTipo(achado)]
    .filter(Boolean)
    .join(', ')
}

const nasTrilhas = new Set(DISCOS_DAS_TRILHAS.map((d) => d.albumId))

/** O que a ordem por importância lê de cada achado. */
export function paraOrdenar(achado: AchadoDaBusca): Achado {
  const { aba, mbid, nome } = achado
  const base = { tipo: aba, id: mbid, nome }
  if (ehColecao(achado))
    return {
      ...base,
      doUsuario: achado.doUsuario,
      // Listas e pessoas vêm do servidor já escolhidas pelo texto.
      conhecido: true,
    }
  const { posicao, doUsuario } = achado
  return {
    ...base,
    posicao,
    doUsuario,
    conhecido:
      posicao !== undefined || (aba === 'albuns' && nasTrilhas.has(mbid)),
    ...(achado.aba !== 'artistas' && { artista: achado.artista }),
  }
}

/** Cada um no lugar da primeira vez em que aparece. */
export function semRepetir<T>(
  itens: readonly T[],
  chave: (item: T) => string,
): T[] {
  const vistos = new Set<string>()
  return itens.filter((item) => {
    const esta = chave(item)
    return !vistos.has(esta) && vistos.add(esta)
  })
}
