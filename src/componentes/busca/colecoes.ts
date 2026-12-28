// As coleções que a busca acha (decisão 0103): trilhas, jornadas, listas e
// pessoas. Aqui, cada uma vira uma linha ou um cartão; a ordem é de
// src/dominio/relevancia.ts.

import type { ListaPublica, Perfil } from '../../conta/comunidade'
import type {
  ItemDeLista,
  JornadaPropria,
  Lista,
  RetratoDeAlbum,
} from '../../dados/banco'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import {
  contarOsDiscos,
  discosDaLista,
  tamanhoDaLista,
} from '../../dominio/colecoes'
import { anoDe } from '../../dominio/datas'
import type { JornadaPublica } from '../../conta/jornadas'
import {
  creditoDaJornada,
  discosNaOrdem,
  rotaDoLink,
} from '../../dominio/jornadasProprias'
import { discosEmOrdem, type Trilha } from '../../dominio/trilhas'
import { juntar } from '../metaDoArtista'
import { albumDoIndice } from './resultados'

export type AbaDeColecao = 'trilhas' | 'jornadas' | 'listas' | 'pessoas'

export interface ColecaoDaBusca {
  aba: AbaDeColecao
  /** O id dela, no lugar do MBID dos outros resultados. */
  mbid: string
  nome: string
  meta: string
  endereco: string
  /** As capas, na ordem; nenhuma numa pessoa. */
  discos: ReadonlyArray<Pick<RetratoDeAlbum, 'albumId' | 'titulo'>>
  /** Só nas pessoas. */
  perfil?: Perfil
  doUsuario?: true
}

export function trilhaDaBusca(
  trilha: Trilha,
  artista?: { mbid: string; nome: string },
): ColecaoDaBusca {
  const dele = artista
    ? trilha.discos.filter((d) => d.artistaId === artista.mbid).length
    : 0
  return {
    aba: 'trilhas',
    mbid: trilha.id,
    nome: trilha.nome,
    meta:
      contarOsDiscos(trilha.discos.length) +
      (dele ? `, ${dele} de ${artista!.nome}` : ''),
    endereco: `/trilhas/${trilha.id}`,
    discos: discosEmOrdem(trilha).map(({ albumId, titulo }) => ({
      albumId,
      titulo,
    })),
  }
}

export const jornadaDaBusca = (jornada: JornadaPropria): ColecaoDaBusca => ({
  aba: 'jornadas',
  mbid: jornada.id,
  nome: jornada.nome,
  meta: juntar([
    creditoDaJornada(jornada),
    contarOsDiscos(jornada.discos.length),
  ]),
  endereco: `/jornadas/${jornada.id}`,
  discos: discosNaOrdem(jornada),
  doUsuario: true,
})

/** A de outra pessoa, para todos (decisão 0110): abre pelo link dela. */
export const jornadaPublicaDaBusca = ({
  codigo,
  autor,
  jornada,
}: JornadaPublica): ColecaoDaBusca => ({
  aba: 'jornadas',
  mbid: codigo,
  nome: jornada.nome,
  meta: juntar([
    creditoDaJornada({ de: { codigo, autor } }),
    contarOsDiscos(jornada.discos.length),
  ]),
  endereco: rotaDoLink(jornada.nome, codigo),
  discos: discosNaOrdem(jornada),
})

export const listaDaBusca = (
  lista: Lista,
  itens: readonly ItemDeLista[],
): ColecaoDaBusca => ({
  aba: 'listas',
  mbid: lista.id,
  nome: lista.nome,
  meta: juntar([
    'Criada por você',
    tamanhoDaLista({
      ...lista,
      itens: itens.filter((i) => i.listaId === lista.id),
    }),
  ]),
  endereco: `/listas/${lista.id}`,
  discos: discosDaLista(lista, itens),
  doUsuario: true,
})

export const listaPublicaDaBusca = (lista: ListaPublica): ColecaoDaBusca => ({
  aba: 'listas',
  mbid: lista.id,
  nome: lista.nome,
  meta: juntar([
    `De ${lista.autor.nome ?? `@${lista.autor.arroba}`}`,
    tamanhoDaLista(lista),
  ]),
  endereco: `/comunidade/${lista.id}`,
  discos: [
    ...new Map(
      (lista.discos ?? lista.itens.map((i) => i.retrato.album)).map((d) => [
        d.albumId,
        d,
      ]),
    ).values(),
  ],
})

export const pessoaDaBusca = (perfil: Perfil): ColecaoDaBusca => ({
  aba: 'pessoas',
  mbid: perfil.id,
  nome: perfil.nome ?? `@${perfil.arroba}`,
  meta: `@${perfil.arroba}`,
  endereco: `/pessoa/${perfil.arroba}`,
  discos: [],
  perfil,
})

/** Os discos das trilhas: a Discoteca os conhece sem perguntar a ninguém. */
export const DISCOS_DAS_TRILHAS = [
  ...new Map(
    TRILHAS.flatMap((t) => t.discos).map((d) => [d.albumId, d]),
  ).values(),
]

/** Um disco de trilha, como o do índice. */
export const albumDaTrilha = (d: (typeof DISCOS_DAS_TRILHAS)[number]) =>
  albumDoIndice({
    mbid: d.albumId,
    nome: d.titulo,
    nomeSemAcentos: '',
    artista: d.artista,
    artistaMbid: d.artistaId,
    ano: anoDe(d.data),
  })
