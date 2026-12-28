// Completar o artista (docs/correcoes.md, decisão 0083): o que falta na página
// dele e o que a comunidade já completou. O que foi aceito preenche o vazio:
// quando a fonte passa a ter o dado, vale o dela.

import type { ArtistaMB } from '../api/musicbrainz'
import { ehPessoa, fichaDoArtista, type Ficha } from './artista'
import type { CorrecaoAceita, ValorDaFoto } from './correcoes'

export type Parte =
  'foto' | 'biografia' | 'inicio' | 'origem' | 'genero' | 'discos'

/** O que foi aceito de um artista. */
export interface DadosDaComunidade {
  foto?: ValorDaFoto & { id: string; arroba?: string }
  bio?: { texto: string; arroba?: string }
  inicio?: string
  origem?: string
  genero?: string
}

export const NADA_DA_COMUNIDADE: DadosDaComunidade = {}

export function dadosDoArtista(
  aceitas: readonly CorrecaoAceita[],
): DadosDaComunidade {
  const dados: DadosDaComunidade = {}
  for (const c of aceitas) {
    if (c.campo === 'artista_foto')
      dados.foto = { ...c.valor, id: c.id, arroba: c.arroba }
    else if (c.campo === 'artista_bio')
      dados.bio = { texto: c.valor.texto, arroba: c.arroba }
    else if (c.campo === 'artista_inicio') dados.inicio = c.valor.data
    else if (c.campo === 'artista_origem') dados.origem = c.valor.nome
    else if (c.campo === 'artista_genero') dados.genero = c.valor.nome
  }
  return dados
}

/** A ficha com os vazios preenchidos. */
export function fichaCompleta(
  artista: ArtistaMB,
  daComunidade: DadosDaComunidade,
): Ficha {
  const ficha = fichaDoArtista(artista)
  return {
    ...ficha,
    inicio: ficha.inicio ?? daComunidade.inicio ?? null,
    origem: ficha.origem ?? daComunidade.origem ?? null,
    generos:
      ficha.generos.length === 0 && daComunidade.genero
        ? [daComunidade.genero]
        : ficha.generos,
  }
}

/** Os discos com a data que a comunidade confirmou. */
export function comDatasDaComunidade<
  T extends { id: string; 'first-release-date'?: string | null },
>(grupos: readonly T[], dataDe: (albumId: string) => string | undefined): T[] {
  return grupos.map((g) => comDataDaComunidade(g, dataDe(g.id)))
}

export const comDataDaComunidade = <
  T extends { 'first-release-date'?: string | null },
>(
  grupo: T,
  data: string | undefined,
): T => (data ? { ...grupo, 'first-release-date': data } : grupo)

/** O que a página já leu; o que ainda não chegou, ou falhou, não é falta. */
export interface JaLido {
  artista: ArtistaMB
  daComunidade: DadosDaComunidade
  temFoto: boolean
  /** undefined enquanto não se sabe se há um artigo. */
  temBiografia?: boolean
  /** Discos da loja cuja data ninguém confirmou (decisão 0080). */
  discosSemData: number
}

/** Na ordem da lista. */
export function faltasDoArtista({
  artista,
  daComunidade,
  temFoto,
  temBiografia,
  discosSemData,
}: JaLido): Parte[] {
  const ficha = fichaCompleta(artista, daComunidade)
  const faltas: Array<Parte | false> = [
    !temFoto && !daComunidade.foto && 'foto',
    temBiografia === false && !daComunidade.bio && 'biografia',
    !ficha.inicio && 'inicio',
    !ficha.origem && 'origem',
    ficha.generos.length === 0 && 'genero',
    discosSemData > 0 && 'discos',
  ]
  return faltas.filter((f) => f !== false)
}

/**
 * Uma data ou uma origem a menos não pede um convite na página; a falta da
 * foto, da biografia ou da data dos discos, sim.
 */
export const pedeConvite = (faltas: readonly Parte[]): boolean =>
  faltas.some((f) => f === 'foto' || f === 'biografia' || f === 'discos')

/** O nome da parte na lista e no título da tela dela. */
export function nomeDaParte(parte: Parte, tipo?: string | null): string {
  switch (parte) {
    case 'foto':
      return 'Foto'
    case 'biografia':
      return 'Biografia'
    case 'inicio':
      return ehPessoa(tipo) ? 'Data de nascimento' : 'Data de formação'
    case 'origem':
      return 'Origem'
    case 'genero':
      return 'Gênero principal'
    case 'discos':
      return 'Data original dos discos'
  }
}

/** No meio da frase: "a foto, a origem e o gênero". */
export function faltasEmFrase(
  faltas: readonly Parte[],
  tipo?: string | null,
): string {
  return new Intl.ListFormat('pt-BR').format(
    faltas.map((parte) =>
      parte === 'genero'
        ? 'o gênero'
        : `a ${nomeDaParte(parte, tipo).toLowerCase()}`,
    ),
  )
}

/**
 * "10/05/2014", "05/2014" ou "2014" no formato das fontes; null se não é uma
 * data de verdade ou se ela ainda não chegou.
 */
export function dataDigitada(texto: string, hoje: string): string | null {
  const [, dia, mes, ano] =
    /^(?:(?:(\d{1,2})[/.-])?(\d{1,2})[/.-])?(\d{4})$/.exec(texto.trim()) ?? []
  if (!ano || Number(ano) < 1000) return null
  const data = [ano, mes?.padStart(2, '0'), dia?.padStart(2, '0')]
    .filter(Boolean)
    .join('-')
  const inteira = `${data}${'-01-01'.slice(data.length - 4)}`
  const lida = new Date(`${inteira}T00:00:00Z`)
  if (
    Number.isNaN(lida.getTime()) ||
    lida.toISOString().slice(0, 10) !== inteira ||
    inteira > hoje
  )
    return null
  return data
}
