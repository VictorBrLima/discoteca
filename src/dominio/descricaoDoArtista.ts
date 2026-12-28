// A descrição que diferencia artistas na busca vem do MusicBrainz em inglês e
// segue quase sempre a mesma fórmula: origem, gêneros e o que a pessoa ou o
// grupo faz ("US indie rock band"). Traduz só o que entende inteiro: o resto não
// aparece, porque o país e o tipo já estão na linha de baixo. As
// frases livres do índice têm a tradução pronta em descricoesProntas.ts.
//
// Quem canta, compõe ou produz aparece pelo verbo, porque a fonte não diz o
// gênero da pessoa e "cantor" ou "cantora" seria um palpite.

import { DESCRICOES_PRONTAS } from './descricoesProntas.ts'
import { nomeDoGenero } from './generos.ts'

/** A origem em inglês → [o país como a linha de baixo o escreve, com "de"]. */
const ORIGENS: Readonly<Record<string, readonly [string, string]>> = {
  ...porPais('Alemanha', 'da Alemanha', 'german', 'de'),
  ...porPais('Argentina', 'da Argentina', 'argentine', 'argentinian'),
  ...porPais('Austrália', 'da Austrália', 'australian', 'au'),
  ...porPais('Áustria', 'da Áustria', 'austrian'),
  ...porPais('Barbados', 'de Barbados', 'barbadian'),
  ...porPais('Bélgica', 'da Bélgica', 'belgian'),
  ...porPais('Brasil', 'do Brasil', 'brazilian', 'brazillian', 'brazil'),
  ...porPais('Canadá', 'do Canadá', 'canadian', 'ca'),
  ...porPais('Chile', 'do Chile', 'chilean'),
  ...porPais('Colômbia', 'da Colômbia', 'colombian'),
  ...porPais('Coreia do Sul', 'da Coreia do Sul', 'south korean', 'korean'),
  ...porPais('Cuba', 'de Cuba', 'cuban'),
  ...porPais('Dinamarca', 'da Dinamarca', 'danish'),
  ...porPais('Espanha', 'da Espanha', 'spanish'),
  ...porPais(
    'Estados Unidos',
    'dos Estados Unidos',
    'american',
    'us',
    'u.s.',
    'usa',
  ),
  ...porPais('Finlândia', 'da Finlândia', 'finnish'),
  ...porPais('França', 'da França', 'french', 'fr'),
  ...porPais('Grécia', 'da Grécia', 'greek'),
  ...porPais('Islândia', 'da Islândia', 'icelandic'),
  ...porPais('Irlanda', 'da Irlanda', 'irish'),
  ...porPais('Itália', 'da Itália', 'italian'),
  ...porPais('Jamaica', 'da Jamaica', 'jamaican'),
  ...porPais('Japão', 'do Japão', 'japanese'),
  ...porPais('México', 'do México', 'mexican'),
  ...porPais('Noruega', 'da Noruega', 'norwegian'),
  ...porPais('Nova Zelândia', 'da Nova Zelândia', 'new zealand'),
  ...porPais('Países Baixos', 'dos Países Baixos', 'dutch'),
  ...porPais('Polônia', 'da Polônia', 'polish'),
  ...porPais('Portugal', 'de Portugal', 'portuguese'),
  ...porPais('Reino Unido', 'do Reino Unido', 'british', 'uk', 'gb'),
  // A Inglaterra e as vizinhas dizem mais que "Reino Unido".
  ...porPais('Inglaterra', 'da Inglaterra', 'english'),
  ...porPais('Escócia', 'da Escócia', 'scottish'),
  ...porPais('País de Gales', 'do País de Gales', 'welsh'),
  ...porPais('Irlanda do Norte', 'da Irlanda do Norte', 'northern irish'),
  ...porPais('Rússia', 'da Rússia', 'russian'),
  ...porPais('Suécia', 'da Suécia', 'swedish'),
  ...porPais('Venezuela', 'da Venezuela', 'venezuelan'),
}

function porPais(pais: string, de: string, ...nomes: string[]) {
  return Object.fromEntries(nomes.map((n) => [n, [pais, de] as const]))
}

/** O grupo ou a pessoa por um nome que serve a todos: "banda de rock". */
const NOMES: Readonly<Record<string, string>> = {
  artist: 'artista',
  band: 'banda',
  'boy band': 'boy band',
  boyband: 'boy band',
  'boy group': 'boy band',
  dj: 'DJ',
  duo: 'duo',
  'girl group': 'girl group',
  group: 'grupo',
  musician: 'artista',
  project: 'projeto',
  rapper: 'rapper',
  supergroup: 'supergrupo',
  trio: 'trio',
}

/** O que a pessoa faz, pelo verbo. */
const VERBOS: Readonly<Record<string, readonly string[]>> = {
  actor: ['atua'],
  actress: ['atua'],
  bassist: ['toca baixo'],
  composer: ['compõe'],
  dancer: ['dança'],
  drummer: ['toca bateria'],
  guitarist: ['toca guitarra'],
  keyboardist: ['toca teclado'],
  'multi-instrumentalist': ['toca vários instrumentos'],
  pianist: ['toca piano'],
  'record producer': ['produz'],
  producer: ['produz'],
  'music producer': ['produz'],
  'score composer': ['compõe trilhas sonoras'],
  singer: ['canta'],
  'singer-songwriter': ['canta', 'compõe'],
  songwriter: ['compõe'],
  trumpeter: ['toca trompete'],
  vocalist: ['canta'],
}

const OFICIOS = [...Object.keys(NOMES), ...Object.keys(VERBOS)].sort(
  (a, b) => b.length - a.length,
)

/** Os gêneros das descrições que ficam com o nome de fora. */
const DE_FORA: ReadonlySet<string> = new Set(
  `alt-country|ambient|art pop|art rock|axé|baile funk|black metal|blues|blues rock|bossa nova|breakcore|britpop|
  chillwave|chiptune|country|country rock|dance|digital hardcore|dancehall|death metal|doom metal|dream pop|drum and bass|dubstep|electro house|electro swing|
  edm|electropop|emo|eurodance|folk|forró|funk|glam rock|groove metal|grunge|hard rock|hardcore|
  hardcore punk|heavy metal|hip hop|hip-hop|house|idm|indie|indie folk|
  indie pop|indie rock|jazz|k-pop|math rock|melodic death metal|melodic hardcore|metal|metalcore|mpb|
  new wave|noise rock|nu metal|pagode|pop|pop punk|pop rock|post-hardcore|
  post-metal|post-punk|post-rock|power metal|power pop|prog rock|punk|punk rock|r&b|
  rap|reggae|rock|samba|samba-reggae|samba-rock|sertanejo|shoegaze|ska|ska punk|slowcore|sludge metal|soft rock|soul|stoner rock|synthpop|
  synth-pop|synthwave|techno|thrash metal|trance|trap|trip hop|trip-hop`
    .split('|')
    .map((g) => g.trim()),
)

/** Os que, sozinhos em português, pedem "música" antes. */
const COM_MUSICA: Readonly<Record<string, string>> = {
  electronic: 'música eletrônica',
  experimental: 'música experimental',
  christian: 'música cristã',
}

function genero(nome: string): string | null {
  if (Object.hasOwn(COM_MUSICA, nome)) return COM_MUSICA[nome]
  if (nome === 'alternative') return 'rock alternativo'
  const traduzido = nomeDoGenero(nome)
  if (traduzido.toLowerCase() !== nome) return traduzido
  return DE_FORA.has(nome) ? traduzido : null
}

/** "a, b e c". */
function juntar(partes: readonly string[]): string {
  return partes.length < 2
    ? partes.join('')
    : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
}

const separar = (texto: string) =>
  texto
    .replace(/\b(electronic|experimental) music\b/g, '$1')
    .replace(/\bsynth pop\b/g, 'synth-pop')
    .replace(/\bpost (?=hardcore|punk|rock|metal)/g, 'post-')
    .replace(/\b(indie|pop|blues|punk)-rock\b/g, '$1 rock')
    .replace(/\balt\.? rock\b/g, 'alternative rock')
    .split(/\s*[/,&|]\s*(?:and\s+)?|\s+and\s+/)
    .map((p) => p.trim())
    .filter(Boolean)

/** Tira do começo a origem mais longa que se conhece. */
function tirarOrigem(texto: string) {
  const nome = Object.keys(ORIGENS)
    .filter((n) => texto.startsWith(`${n} `))
    .sort((a, b) => b.length - a.length)[0]
  return nome
    ? { origem: ORIGENS[nome], resto: texto.slice(nome.length + 1) }
    : { origem: undefined, resto: texto }
}

/** O que faz e de quê, e de onde; null se sobrar alguma palavra sem tradução. */
function lerFormula(texto: string) {
  const { origem, resto } = tirarOrigem(texto.toLowerCase())
  const nomes: string[] = []
  const verbos: string[] = []
  const generos: string[] = []
  // O & e o "and" destes dois são do nome, e não da lista.
  const inteiros = resto
    .replaceAll('r&b', 'r+b')
    .replace(/\bdrum (?:&|and|n) bass\b/g, 'drum+bass')
  for (const parte of separar(inteiros)) {
    const pedaco = parte
      .replaceAll('r+b', 'r&b')
      .replaceAll('drum+bass', 'drum and bass')
    const oficio = OFICIOS.find((o) => pedaco === o || pedaco.endsWith(` ${o}`))
    const antes = oficio ? pedaco.slice(0, -oficio.length).trim() : pedaco
    if (antes) {
      const lido = genero(antes)
      if (!lido) return null
      generos.push(lido)
    }
    if (oficio && NOMES[oficio]) nomes.push(NOMES[oficio])
    else if (oficio) verbos.push(...VERBOS[oficio])
  }
  const deQue = juntar([...new Set(generos)])
  const fazem = juntar([...new Set(verbos)])
  if (nomes.length > 0)
    return {
      origem,
      frase:
        juntar([...new Set(nomes)]) +
        (deQue && ` de ${deQue}`) +
        (fazem && ` que ${fazem}`),
    }
  // "toca piano música clássica" pede outra frase: fica como veio.
  if (/^(?:atua|dança|toca|compõe trilhas)/.test(verbos.at(-1) ?? '') && deQue)
    return null
  const frase = [fazem, deQue].filter(Boolean).join(' ')
  return frase ? { origem, frase } : null
}

/** Quem catalogou já escreveu em português: "cantora brasileira". */
const EM_PORTUGUES =
  /^(?!.*\b(?:and|brazilian|by|duo|from|in|of|singer|the|with)\b).*\b(?:brasileir[ao]s?|cantora?|dupla|sertanej[ao]s?)\b/i

/** "US rapper Colson Baker": a fórmula e, no fim, o nome de batismo. */
const COM_NOME = new RegExp(
  `^(.*\\b(?:${OFICIOS.join('|')})) ((?:\\p{Lu}[\\p{L}'’.-]+ ?){2,4})$`,
  'u',
)

/**
 * A descrição em português; vazia sem tradução (decisão 0098) ou quando só
 * repetiria a linha de baixo (`meta`: "Suécia • Banda").
 */
export function descricaoDoArtistaNaBusca(
  original: string,
  meta = '',
): string | undefined {
  // O MusicBrainz escreve com o hífen tipográfico (U+2010).
  const texto = original.replace(/\u2010/g, '-').trim()
  if (Object.hasOwn(DESCRICOES_PRONTAS, texto)) return DESCRICOES_PRONTAS[texto]

  const antes = /^(?:formerly|fka) (?!(?:of|known|a|the) )(.+)$/i.exec(texto)
  if (antes) return `antes ${antes[1]}`

  const [, comNome, nome] = COM_NOME.exec(texto) ?? []
  const [, comLugar, lugar] = /^([^,]+) from (\p{Lu}.+)$/u.exec(texto) ?? []
  const lida = lerFormula(comNome ?? comLugar ?? texto)
  if (!lida) return EM_PORTUGUES.test(texto) ? texto : undefined

  const { origem, frase } = lida
  const jaDiz = (parte: string) =>
    meta.toLowerCase().includes(parte.toLowerCase())
  const deOnde = lugar
    ? `de ${lugar}`
    : origem && !jaDiz(origem[0])
      ? origem[1]
      : undefined
  // "canta", sozinho, não separa ninguém.
  if (!nome && !deOnde && (frase === 'canta' || jaDiz(frase))) return undefined
  return [nome, frase, deOnde].filter(Boolean).join(', ')
}
