// Texto para comparação na busca (fase-1.md, Busca, "Comparação tolerante").
// O índice grava o nome já normalizado, e a busca (F1-5) normaliza o que o
// usuário digita com a mesma função.

/** Acentos latinos depois da decomposição (NFD): agudo, til, cedilha… */
const ACENTOS = /[\u0300-\u036f]/g
/**
 * Letras próprias, que a decomposição não separa em letra + acento, trocadas
 * pelo que se digita num teclado comum ("MØ" vira "mo", "Ænima" vira
 * "aenima"). Já em minúsculas.
 */
const LETRAS_PROPRIAS: Record<string, string> = {
  ø: 'o',
  æ: 'ae',
  œ: 'oe',
  ß: 'ss',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ı: 'i',
}
const LETRA_PROPRIA = new RegExp(
  `[${Object.keys(LETRAS_PROPRIAS).join('')}]`,
  'g',
)
/** Apóstrofo reto, curvo e modificador, e ponto: somem sem separar palavras. */
const QUE_SOMEM = /['’ʼ.]/g
/** Qualquer outra coisa que não seja letra, número ou sinal de outro alfabeto. */
const SEPARADORES = /[^\p{L}\p{N}\p{M}]+/gu

const nomes = new Intl.Collator('pt-BR', { sensitivity: 'base' })

/** Ordem alfabética, sem contar acentos nem maiúsculas. */
export const compararNomes = (a: string, b: string): number =>
  nomes.compare(a, b)

/**
 * Minúsculas, sem acentos e sem pontuação. Apóstrofo e ponto somem
 * ("R.E.M." vira "rem"); a outra pontuação separa palavras ("AC/DC" vira
 * "ac dc"). Letras como ø, æ e ß viram as simples ("o", "ae", "ss").
 * Letras de outros alfabetos ficam como estão.
 */
export function normalizar(texto: string): string {
  return (
    texto
      .normalize('NFD')
      // Só os acentos latinos: tirar todos os sinais (\p{M}) desmontaria,
      // por exemplo, o "ディ" japonês em "テイ".
      .replace(ACENTOS, '')
      .normalize('NFC')
      .toLowerCase()
      .replace(LETRA_PROPRIA, (letra) => LETRAS_PROPRIAS[letra])
      .replace(QUE_SOMEM, '')
      .replace(SEPARADORES, ' ')
      .trim()
  )
}

/** "Rap nacional: o começo" vira "rap-nacional-o-comeco"; pode dar vazio. */
export const emEndereco = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
