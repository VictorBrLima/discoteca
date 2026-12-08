// Texto para comparação na busca (fase-1.md, Busca, "Comparação tolerante").
// O índice grava o nome já normalizado, e a busca (F1-5) normaliza o que o
// usuário digita com a mesma função.

/** Acentos latinos depois da decomposição (NFD): agudo, til, cedilha… */
const ACENTOS = /[̀-ͯ]/g
/** Apóstrofo reto, curvo e modificador, e ponto: somem sem separar palavras. */
const QUE_SOMEM = /['’ʼ.]/g
/** Qualquer outra coisa que não seja letra, número ou sinal de outro alfabeto. */
const SEPARADORES = /[^\p{L}\p{N}\p{M}]+/gu

/**
 * Minúsculas, sem acentos e sem pontuação. Apóstrofo e ponto somem
 * ("R.E.M." vira "rem"); a outra pontuação separa palavras ("AC/DC" vira
 * "ac dc"). Letras de outros alfabetos ficam como estão.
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
      .replace(QUE_SOMEM, '')
      .replace(SEPARADORES, ' ')
      .trim()
  )
}
