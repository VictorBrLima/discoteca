// Comparação tolerante da busca local (fase-1.md, Busca, "Comparação
// tolerante"), sem biblioteca. O texto digitado passa pelo mesmo
// `normalizar` que gerou o `nomeSemAcentos` do índice.

import { normalizar } from './texto.ts'

export interface Consulta {
  /** Os termos normalizados; vazio quando o texto é só de símbolos ("÷"). */
  termos: string[]
  /** O texto digitado em minúsculas e sem espaços, para os nomes só de símbolos. */
  original: string
}

/** Um item que a busca compara: o do índice ou um dos itens do usuário. */
export interface Comparavel {
  nome: string
  nomeSemAcentos: string
}

/**
 * Qualidade do casamento, da melhor para a pior. Com erro, soma-se o número
 * de erros: 1 erro dá 3, 2 erros dão 4.
 */
const IGUAL = 0
const COMECO_DO_NOME = 1
const COMECO_DE_PALAVRAS = 2
const COM_ERRO = 2

/** Texto em minúsculas e sem espaços, para comparar nomes só de símbolos. */
function semEspacos(texto: string): string {
  return texto.toLowerCase().replace(/\s+/g, '')
}

/** A consulta pronta para comparar com cada item; null se não há o que buscar. */
export function prepararConsulta(texto: string): Consulta | null {
  const original = semEspacos(texto)
  if (!original) return null
  const normalizado = normalizar(texto)
  return { termos: normalizado ? normalizado.split(' ') : [], original }
}

/** Erros aceitos num termo: nenhum até 3 letras, 1 de 4 a 7, 2 a partir de 8. */
function errosAceitos(tamanho: number): number {
  if (tamanho >= 8) return 2
  if (tamanho >= 4) return 1
  return 0
}

/**
 * Menor distância entre o termo e algum começo da palavra, contando letra
 * trocada, faltando, sobrando ou duas vizinhas invertidas como 1 erro
 * (distância de Damerau-Levenshtein restrita). Para no limite: acima dele,
 * devolve limite + 1.
 */
function distanciaAoComeco(
  termo: readonly string[],
  palavra: readonly string[],
  limite: number,
): number {
  const m = termo.length
  // Um começo com mais de m + limite letras já passou do limite.
  const n = Math.min(palavra.length, m + limite)
  // Três linhas da tabela: a de dois termos atrás serve à inversão.
  let antes2: number[] = []
  let antes = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const atual = [i]
    let menorDaLinha = i
    for (let j = 1; j <= n; j++) {
      const custo = termo[i - 1] === palavra[j - 1] ? 0 : 1
      let d = Math.min(antes[j] + 1, atual[j - 1] + 1, antes[j - 1] + custo)
      if (
        i > 1 &&
        j > 1 &&
        termo[i - 1] === palavra[j - 2] &&
        termo[i - 2] === palavra[j - 1]
      )
        d = Math.min(d, antes2[j - 2] + 1)
      atual.push(d)
      menorDaLinha = Math.min(menorDaLinha, d)
    }
    if (menorDaLinha > limite) return limite + 1
    antes2 = antes
    antes = atual
  }
  // Qualquer começo da palavra serve: o menor valor da última linha.
  return Math.min(...antes)
}

/** As palavras de um nome, já separadas em letras, e o nome todo junto. */
interface NomePreparado {
  junto: string
  /** As palavras e, por último, o nome junto, cada um como lista de letras. */
  candidatas: string[][]
}

/**
 * O nome preparado de cada item, guardado enquanto o item existir: o índice
 * tem os mesmos objetos a cada tecla, e o trabalho de separar as palavras de
 * 2000 nomes acontece uma vez só.
 */
const preparados = new WeakMap<Comparavel, NomePreparado>()

function preparar(item: Comparavel): NomePreparado {
  let preparado = preparados.get(item)
  if (!preparado) {
    const palavras = item.nomeSemAcentos.split(' ')
    const junto = palavras.join('')
    preparado = { junto, candidatas: [...palavras, junto].map((p) => [...p]) }
    preparados.set(item, preparado)
  }
  return preparado
}

/**
 * Quanto o item casa com a consulta: um número em que menor é melhor
 * (nome igual, nome que começa pelo texto, texto no começo de palavras, com
 * erros), ou null se não casa. Cada termo casa com o começo de uma palavra
 * do nome, ou do nome todo junto ("acdc" acha "AC/DC").
 */
export function casar(consulta: Consulta, item: Comparavel): number | null {
  // Texto só de símbolos: compara com o nome como foi escrito, pelo começo.
  if (consulta.termos.length === 0) {
    const nome = semEspacos(item.nome)
    if (nome === consulta.original) return IGUAL
    return nome.startsWith(consulta.original) ? COMECO_DO_NOME : null
  }
  // Nome só de símbolos ("÷") não casa com texto que tem letras.
  if (!item.nomeSemAcentos) return null

  const texto = consulta.termos.join(' ')
  const textoJunto = consulta.termos.join('')
  const { junto: nomeJunto, candidatas } = preparar(item)
  if (item.nomeSemAcentos === texto || nomeJunto === textoJunto) return IGUAL
  if (item.nomeSemAcentos.startsWith(texto) || nomeJunto.startsWith(textoJunto))
    return COMECO_DO_NOME

  let erros = 0
  for (const termo of consulta.termos) {
    const letras = [...termo]
    const limite = errosAceitos(letras.length)
    let menor = limite + 1
    for (const palavra of candidatas) {
      menor = Math.min(menor, distanciaAoComeco(letras, palavra, limite))
      if (menor === 0) break
    }
    if (menor > limite) return null
    erros += menor
  }
  return erros === 0 ? COMECO_DE_PALAVRAS : COM_ERRO + erros
}

/** O nome com o artista ao lado, uma vez por item: ver `preparados`. */
const nomesComArtista = new WeakMap<Comparavel, Comparavel>()

/**
 * Para "creep tlc" achar a música pelo título e pelo artista juntos. Aqui não
 * há tolerância a erro: "creep" está a uma letra de "Creedence", e a busca por
 * um título traria músicas famosas que não têm nada com ele.
 */
export function casarComArtista(
  consulta: Consulta,
  item: Comparavel & { artista?: string },
): number | null {
  let junto = nomesComArtista.get(item)
  if (!junto) {
    const nome = `${item.nome} ${item.artista ?? ''}`
    junto = { nome, nomeSemAcentos: normalizar(nome) }
    nomesComArtista.set(item, junto)
  }
  const qualidade = casar(consulta, junto)
  return qualidade !== null && qualidade <= COMECO_DE_PALAVRAS
    ? qualidade
    : null
}

/** Um trecho de duas palavras curtas ("in the") está em muitos discos. */
const LETRAS_DE_UM_TRECHO = 7

/**
 * Quanto o texto é o nome de um disco (decisão 0078), e não de um artista ou
 * de uma música: o título igual, um trecho dele com duas palavras ou mais, ou
 * o título inteiro com o artista ("nó na orelha criolo"). Uma palavra solta só
 * vale como título inteiro, para "black" não trazer todo disco com ela.
 */
export function casarDisco(
  consulta: Consulta,
  disco: Comparavel & { artista: string },
): number | null {
  if (casar(consulta, disco) === IGUAL) return IGUAL
  const { termos } = consulta
  if (termos.length < 2 || !disco.nomeSemAcentos) return null
  const texto = termos.join(' ')
  const nome = ` ${disco.nomeSemAcentos}`
  if (texto.length >= LETRAS_DE_UM_TRECHO && nome.includes(` ${texto}`))
    return nome.startsWith(` ${texto}`) ? COMECO_DO_NOME : COMECO_DE_PALAVRAS

  // Com o artista: o título todo está no texto, e o que sobra é do artista.
  const sobra = ` ${texto} `.split(`${nome} `)
  if (sobra.length !== 2) return null
  const doArtista = sobra.join(' ').trim().split(/\s+/)
  const artista = ` ${normalizar(disco.artista)}`
  return doArtista.every((termo) => artista.includes(` ${termo}`))
    ? COMECO_DE_PALAVRAS
    : null
}

/** Quantos discos dizem o artista; as faixas são só do primeiro. */
const DISCOS_DO_TEXTO = 3

/** Os discos que o texto nomeia, o melhor primeiro; no empate, a ordem dada. */
export function discosDoTexto<T>(
  consulta: Consulta,
  discos: readonly T[],
  ler: (disco: T) => { nome: string; artista?: string | null },
): T[] {
  return discos
    .flatMap((disco) => {
      const { nome, artista } = ler(disco)
      const qualidade = casarDisco(consulta, {
        nome,
        nomeSemAcentos: normalizar(nome),
        artista: artista ?? '',
      })
      return qualidade === null ? [] : [{ disco, qualidade }]
    })
    .sort((a, b) => a.qualidade - b.qualidade)
    .slice(0, DISCOS_DO_TEXTO)
    .map((c) => c.disco)
}

/** O texto é o nome do item, sem tirar nem pôr. */
export const nomeIgual = (consulta: Consulta, nome: string): boolean =>
  casar(consulta, { nome, nomeSemAcentos: normalizar(nome) }) === IGUAL

/** O nome responde ao texto, com a tolerância da busca. */
export const nomeResponde = (consulta: Consulta, nome: string): boolean =>
  casar(consulta, { nome, nomeSemAcentos: normalizar(nome) }) !== null

/** Um candidato da camada local: do índice ou dos itens do usuário. */
export interface Candidato extends Comparavel {
  mbid: string
  /** Além do MBID, o que torna dois itens o mesmo resultado. */
  chave?: string
  /** Só nas músicas: o texto também pode trazer o artista. */
  comArtista?: boolean
  artista?: string
  /** Regravação do próprio artista: depois das originais. */
  regravacao?: true
  /** Posição no índice (1 = o mais ouvido); itens só do usuário não têm. */
  posicao?: number
  /** Faz parte da história do usuário: jornada, escuta, ♥ ou aberto antes. */
  doUsuario?: boolean
}

type ComChave = Pick<Candidato, 'mbid' | 'chave'>
const jaVisto = (vistos: Set<string>, { mbid, chave }: ComChave) =>
  vistos.has(mbid) || (chave !== undefined && vistos.has(chave))
const marcarVisto = (vistos: Set<string>, { mbid, chave }: ComChave) =>
  vistos.add(mbid).add(chave ?? mbid)

/** Quantos resultados do MusicBrainz entram abaixo dos locais. */
export const LIMITE_REMOTOS = 25

/**
 * A camada local de uma aba, já ordenada (fase-1.md, Busca, "Ordem dos
 * resultados"): os itens do usuário primeiro, depois a qualidade do
 * casamento, depois a posição no índice. Um MBID que está nas duas listas
 * aparece uma vez, como item do usuário.
 */
export function resultadosLocais<T extends Candidato>(
  consulta: Consulta,
  doUsuario: readonly T[],
  doIndice: readonly T[],
  limite = Infinity,
): T[] {
  const vistos = new Set<string>()
  const casados: Array<{ candidato: T; qualidade: number }> = []
  for (const candidato of [...doUsuario, ...doIndice]) {
    if (jaVisto(vistos, candidato)) continue
    const qualidade =
      casar(consulta, candidato) ??
      (candidato.comArtista ? casarComArtista(consulta, candidato) : null)
    if (qualidade === null) continue
    marcarVisto(vistos, candidato)
    casados.push({ candidato, qualidade })
  }
  const usuario = (c: T) => (c.doUsuario ? 0 : 1)
  const posicao = (c: T) => c.posicao ?? Infinity
  return casados
    .sort(
      (a, b) =>
        usuario(a.candidato) - usuario(b.candidato) ||
        a.qualidade - b.qualidade ||
        Number(a.candidato.regravacao ?? 0) -
          Number(b.candidato.regravacao ?? 0) ||
        posicao(a.candidato) - posicao(b.candidato),
    )
    .slice(0, limite)
    .map((c) => c.candidato)
}

/**
 * Os resultados do MusicBrainz abaixo dos que já estão na tela, sem mudar a
 * posição deles (história 6): na ordem do MusicBrainz, sem os MBIDs já
 * mostrados, até o limite.
 */
export function acrescentarRemotos<T extends { mbid: string; chave?: string }>(
  visiveis: readonly T[],
  remotos: readonly T[],
  limite = LIMITE_REMOTOS,
): T[] {
  const vistos = new Set<string>()
  for (const visivel of visiveis) marcarVisto(vistos, visivel)
  const novos: T[] = []
  for (const remoto of remotos) {
    if (novos.length >= limite) break
    if (jaVisto(vistos, remoto)) continue
    marcarVisto(vistos, remoto)
    novos.push(remoto)
  }
  return [...visiveis, ...novos]
}
