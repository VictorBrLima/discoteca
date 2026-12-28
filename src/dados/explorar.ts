// Os gêneros e as décadas que têm página (decisão 0067). O explorar.json sai de
// scripts/gerar-explorar.mjs; os discos ficam em public/paginas.

import type { GeneroDoExplorar, IndiceDoExplorar } from '../dominio/explorar'
import { nomeDoGenero } from '../dominio/generos'
import type { Trilha } from '../dominio/trilhas'
import dados from './explorar.json'
import { trilhaPeloId } from './trilhas/catalogo'

export const EXPLORAR: IndiceDoExplorar = dados

const POR_ID = new Map(EXPLORAR.generos.map((g) => [g.id, g]))
// Pelo nome do MusicBrainz e pelo nosso: as correções vêm em português.
const POR_NOME = new Map(
  EXPLORAR.generos.flatMap((g) => [
    [nomeDoGenero(g.nome).toLocaleLowerCase('pt-BR'), g] as const,
    [g.nome, g] as const,
  ]),
)

export const generoPeloId = (id: string): GeneroDoExplorar | undefined =>
  POR_ID.get(id)

export const generoPeloNome = (nome: string): GeneroDoExplorar | undefined =>
  POR_NOME.get(nome.toLocaleLowerCase('pt-BR'))

/** As trilhas cujo id não é o do gênero. */
const TRILHA_DO_GENERO: Readonly<Record<string, string>> = {
  'alternative-rock': 'rock-alternativo',
  'classic-rock': 'rock-classico',
  electronic: 'eletronica',
  folk: 'folk-e-cantautores',
  'singer-songwriter': 'folk-e-cantautores',
  'indie-pop': 'indie',
  'indie-rock': 'indie',
  'new-wave': 'pos-punk-e-new-wave',
  'post-punk': 'pos-punk-e-new-wave',
  'punk-rock': 'punk',
  'r-and-b': 'rnb-e-soul',
  soul: 'rnb-e-soul',
}

/** A trilha curada do gênero, se a Discoteca tem uma. */
export const trilhaDoGenero = (id: string): Trilha | undefined =>
  trilhaPeloId(TRILHA_DO_GENERO[id] ?? id)
