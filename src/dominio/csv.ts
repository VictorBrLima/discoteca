// Leitura de CSV (decisão 0066), sem biblioteca: os arquivos que outros sites
// exportam são simples, e o do Last.fm pode ter centenas de milhares de linhas.

export class CsvCortado extends Error {}

/** A vírgula, o ponto e vírgula (Excel em português) ou a tabulação. */
function separadorDe(texto: string): string {
  const fim = texto.search(/[\r\n]/)
  const primeira = (fim < 0 ? texto : texto.slice(0, fim)).replace(
    /"[^"]*"/g,
    '',
  )
  const vezes = (s: string) => primeira.split(s).length
  return [',', ';', '\t'].reduce((a, b) => (vezes(b) > vezes(a) ? b : a))
}

/**
 * As linhas do arquivo, cada uma com os seus campos. Aceita quebra de linha
 * dentro de aspas, espaço antes das aspas e aspas soltas no meio do texto.
 * Aspas que nunca fecham são um arquivo cortado: lança `CsvCortado`.
 */
export function lerCsv(texto: string): string[][] {
  const separador = separadorDe(texto)
  const linhas: string[][] = []
  const total = texto.length
  let linha: string[] = []
  let i = texto.charCodeAt(0) === 0xfeff ? 1 : 0

  const acabaEm = (j: number) =>
    j >= total ||
    texto[j] === separador ||
    texto[j] === '\n' ||
    texto[j] === '\r'
  const fimDoCampo = (de: number) => {
    let j = de
    while (!acabaEm(j)) j++
    return j
  }

  while (i < total) {
    let inicio = i
    while (texto[inicio] === ' ') inicio++
    if (texto[inicio] === '"') {
      let campo = ''
      let j = inicio + 1
      for (;;) {
        const aspas = texto.indexOf('"', j)
        if (aspas < 0) throw new CsvCortado()
        campo += texto.slice(j, aspas)
        if (texto[aspas + 1] === '"') {
          campo += '"'
          j = aspas + 2
          continue
        }
        let depois = aspas + 1
        while (texto[depois] === ' ') depois++
        if (acabaEm(depois)) {
          i = depois
          break
        }
        // Aspas soltas: fazem parte do texto.
        campo += '"'
        j = aspas + 1
      }
      linha.push(campo)
    } else {
      const fim = fimDoCampo(i)
      linha.push(texto.slice(i, fim))
      i = fim
    }

    if (texto[i] === separador) {
      i++
      // O separador no fim do arquivo abre um último campo vazio.
      if (i < total) continue
      linha.push('')
    } else if (texto[i] === '\r' && texto[i + 1] === '\n') i += 2
    else i++
    if (linha.length > 1 || linha[0].trim() !== '') linhas.push(linha)
    linha = []
  }
  return linhas
}
