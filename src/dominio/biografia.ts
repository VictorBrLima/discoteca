// A biografia do artista (aba Biografia, decisão 0017): o texto puro da API
// de extratos da Wikipedia, com os títulos de seção como "== Título ==",
// vira introdução e seções. Nenhum HTML do artigo chega à tela.

export interface SecaoDaBio {
  titulo: string
  /** 2 para "== Título ==", 3 para "=== Subtítulo ===", e assim por diante. */
  nivel: number
  paragrafos: string[]
}

export interface Biografia {
  introducao: string[]
  secoes: SecaoDaBio[]
}

/**
 * Seções que não são biografia: referências e links (só títulos no texto
 * puro) e a discografia, que tem aba própria. Saem com as subseções.
 */
const FORA = new Set(
  [
    'Referências',
    'Notas',
    'Notas e referências',
    'Ligações externas',
    'Ver também',
    'Bibliografia',
    'Leitura adicional',
    'Fontes',
    'Discografia',
    'References',
    'Notes',
    'External links',
    'See also',
    'Bibliography',
    'Further reading',
    'Sources',
    'Discography',
  ].map((t) => t.toLowerCase()),
)

const TITULO = /^(={2,6})\s*(.+?)\s*\1$/

/** Divide o extrato em introdução e seções, sem as que não são biografia. */
export function biografiaDoTexto(texto: string): Biografia {
  const introducao: string[] = []
  const todas: SecaoDaBio[] = []
  for (const linha of texto.split('\n').map((l) => l.trim())) {
    if (!linha) continue
    const titulo = TITULO.exec(linha)
    if (titulo)
      todas.push({ titulo: titulo[2], nivel: titulo[1].length, paragrafos: [] })
    else (todas.at(-1)?.paragrafos ?? introducao).push(linha)
  }

  // Tira as seções de fora e tudo o que estiver abaixo delas.
  const dentro: SecaoDaBio[] = []
  let cortarAte: number | null = null
  for (const secao of todas) {
    if (cortarAte !== null && secao.nivel > cortarAte) continue
    cortarAte = FORA.has(secao.titulo.toLowerCase()) ? secao.nivel : null
    if (cortarAte === null) dentro.push(secao)
  }

  // Seção sem texto fica só se abrir uma subseção que ficou.
  const secoes: SecaoDaBio[] = []
  for (let i = dentro.length - 1; i >= 0; i--) {
    const secao = dentro[i]
    const abreSubsecao = secoes.length > 0 && secoes[0].nivel > secao.nivel
    if (secao.paragrafos.length > 0 || abreSubsecao) secoes.unshift(secao)
  }

  return { introducao, secoes }
}
