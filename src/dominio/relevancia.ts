// A ordem dos resultados de tipos diferentes numa lista só (decisão 0103): o
// que mais combina com o texto vem primeiro. Regras puras; quem junta os
// achados é src/componentes/busca/useMistura.ts.

import { casar, casarComArtista, type Consulta } from './busca'
import { normalizar } from './texto'

export type TipoDoAchado =
  | 'artistas'
  | 'trilhas'
  | 'albuns'
  | 'musicas'
  | 'jornadas'
  | 'listas'
  | 'pessoas'

/** O que a regra lê de um resultado, de qualquer tipo. */
export interface Achado {
  tipo: TipoDoAchado
  /** Um por tipo: o mesmo achado por dois caminhos aparece uma vez. */
  id: string
  nome: string
  /** Só nas músicas e nos discos: o texto pode trazer os dois. */
  artista?: string
  /** Lugar no ranking do índice; 1 é o mais ouvido. */
  posicao?: number
  /** Faz parte da história da pessoa. */
  doUsuario?: boolean
  /** A Discoteca já o conhece: índice, trilhas ou a própria pessoa. */
  conhecido?: boolean
  /** O lugar entre os discos, músicas e trilhas do artista procurado. */
  relacionado?: number
}

/** No empate do nome: o artista leva a tudo, a pessoa é a mais rara. */
const PESO_DO_TIPO: Record<TipoDoAchado, number> = {
  artistas: 0,
  trilhas: 0.1,
  albuns: 0.2,
  musicas: 0.3,
  jornadas: 0.35,
  listas: 0.4,
  pessoas: 0.5,
}

/** A história da pessoa adianta, mas não passa na frente do nome exato. */
const DO_USUARIO = 0.5
/** Um homônimo que ninguém daqui ouve não passa na frente do famoso. */
const DESCONHECIDO = 1
/** Depois de quem se chama assim, antes de quem só tem a palavra no nome. */
const RELACIONADO = 1.4
const PASSO_DO_RELACIONADO = 0.1
/** A fonte o trouxe sem o nome responder ao texto. */
const SEM_NOME = 6
/** Até aqui, o nome é o texto ou começa por ele. */
const PELO_NOME = 1

/** De 0 a 0,5: entre nomes que combinam igual, o mais ouvido. */
const popularidade = (posicao = Infinity) =>
  posicao === Infinity ? 0.5 : (0.5 * posicao) / (posicao + 1000)

/** 0 é o nome igual; null, o nome não responde ao texto. */
export function qualidadeDoNome(
  consulta: Consulta,
  { nome, artista }: Pick<Achado, 'nome' | 'artista'>,
): number | null {
  const item = { nome, nomeSemAcentos: normalizar(nome), artista }
  return (
    casar(consulta, item) ?? (artista ? casarComArtista(consulta, item) : null)
  )
}

/** Quanto o achado importa para o texto; menor vem primeiro. */
export function pontos(consulta: Consulta, achado: Achado): number {
  const qualidade = qualidadeDoNome(consulta, achado)
  const peloNome =
    (qualidade ?? SEM_NOME) +
    PESO_DO_TIPO[achado.tipo] +
    popularidade(achado.posicao) -
    (achado.doUsuario ? DO_USUARIO : 0) +
    (achado.conhecido || achado.doUsuario ? 0 : DESCONHECIDO)
  return achado.relacionado === undefined
    ? peloNome
    : Math.min(
        peloNome,
        RELACIONADO + achado.relacionado * PASSO_DO_RELACIONADO,
      )
}

/** O mais importante primeiro, sem repetir; no empate, a ordem dada. */
export function porRelevancia<T extends Achado>(
  consulta: Consulta,
  achados: readonly T[],
): T[] {
  const melhores = new Map<string, { achado: T; valor: number }>()
  for (const achado of achados) {
    const chave = `${achado.tipo}/${achado.id}`
    const valor = pontos(consulta, achado)
    const outro = melhores.get(chave)
    if (!outro || valor < outro.valor) melhores.set(chave, { achado, valor })
  }
  return [...melhores.values()]
    .sort((a, b) => a.valor - b.valor)
    .map(({ achado }) => achado)
}

/** O nome é o texto, ou começa por ele: dá para dizer que é o procurado. */
export function ehOProcurado(consulta: Consulta, achado: Achado): boolean {
  const qualidade = qualidadeDoNome(consulta, achado)
  return qualidade !== null && qualidade <= PELO_NOME
}

/** Um tipo só não toma a lista toda, a não ser que falte com o que encher. */
const POR_TIPO = 3

/** As primeiras `limite`, variadas, sem mudar a ordem entre elas. */
export function variar<T extends Pick<Achado, 'tipo'>>(
  emOrdem: readonly T[],
  limite: number,
): T[] {
  const porTipo = new Map<TipoDoAchado, number>()
  const escolhidas = new Set<T>()
  for (const achado of emOrdem) {
    if (escolhidas.size >= limite) break
    const quantas = porTipo.get(achado.tipo) ?? 0
    if (quantas >= POR_TIPO) continue
    porTipo.set(achado.tipo, quantas + 1)
    escolhidas.add(achado)
  }
  for (const achado of emOrdem) {
    if (escolhidas.size >= limite) break
    escolhidas.add(achado)
  }
  return emOrdem.filter((achado) => escolhidas.has(achado))
}

/** Com menos que isto, "r" traria os discos do primeiro artista com R. */
export const LETRAS_PARA_RELACIONAR = 3

/**
 * De quem são os discos que o texto pede (decisão 0110). `exato` diz que o
 * texto é o nome inteiro; antes disso, o começo do nome já aponta alguém.
 */
export function artistaDoTexto<T extends { nome: string }>(
  consulta: Consulta,
  artistas: readonly T[],
): { artista: T; exato: boolean } | undefined {
  const comQualidade = (procurada: number) =>
    artistas.find(
      ({ nome }) => qualidadeDoNome(consulta, { nome }) === procurada,
    )
  const exato = comQualidade(0)
  if (exato) return { artista: exato, exato: true }
  if (consulta.termos.join(' ').length < LETRAS_PARA_RELACIONAR) return
  const comeca = comQualidade(PELO_NOME)
  return comeca && { artista: comeca, exato: false }
}

type DiscoDaEscolha = Pick<
  Achado,
  'nome' | 'artista' | 'posicao' | 'doUsuario'
> & { mbid: string }

/**
 * Os discos para escolher qual se ouviu (decisão 0110): primeiro os conhecidos
 * que respondem pelo nome, depois os do artista, na ordem dada, e o resto. Com
 * o nome inteiro do artista, só um disco de nome igual passa na frente dos
 * dele. O limite é dos que vieram pelo nome; os do artista entram todos.
 */
export function discosParaEscolher<T extends DiscoDaEscolha>(
  consulta: Consulta,
  porNome: readonly T[],
  doArtista: readonly T[],
  { exato, limite }: { exato: boolean; limite: number },
): T[] {
  const dele = new Set(doArtista.map((d) => d.mbid))
  const outros = porNome.filter((d) => !dele.has(d.mbid)).slice(0, limite)
  const naFrente = (d: T) =>
    (d.posicao !== undefined || d.doUsuario === true) &&
    (!exato || qualidadeDoNome(consulta, { nome: d.nome }) === 0)
  return [
    ...outros.filter(naFrente),
    ...doArtista,
    ...outros.filter((d) => !naFrente(d)),
  ]
}
