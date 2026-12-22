// O texto puro de um artigo da Wikipedia (API de extratos), com os títulos
// de seção como "== Título ==", lido em introdução e seções. A Biografia e o
// Estudo do disco partem daqui. Nenhum HTML do artigo chega à tela.

export interface Secao {
  titulo: string
  /** 2 para "== Título ==", 3 para "=== Subtítulo ===", e assim por diante. */
  nivel: number
  paragrafos: string[]
}

export interface ArtigoLido {
  introducao: string[]
  secoes: Secao[]
}

const TITULO = /^(={2,6})\s*(.+?)\s*\1$/

/**
 * Divide o extrato em introdução e seções. As seções em que `fica` diz não
 * saem com as subseções; as que ficam vazias (tabelas, que o texto puro não
 * traz) também saem.
 */
export function lerArtigo(
  texto: string,
  fica: (titulo: string) => boolean,
): ArtigoLido {
  const introducao: string[] = []
  const todas: Secao[] = []
  for (const linha of texto.split('\n').map((l) => l.trim())) {
    if (!linha) continue
    const titulo = TITULO.exec(linha)
    if (titulo)
      todas.push({ titulo: titulo[2], nivel: titulo[1].length, paragrafos: [] })
    else (todas.at(-1)?.paragrafos ?? introducao).push(linha)
  }

  // Tira as seções de fora e tudo o que estiver abaixo delas.
  const dentro: Secao[] = []
  let cortarAte: number | null = null
  for (const secao of todas) {
    if (cortarAte !== null && secao.nivel > cortarAte) continue
    cortarAte = fica(secao.titulo) ? null : secao.nivel
    if (cortarAte === null) dentro.push(secao)
  }

  // Seção sem texto fica só se abrir uma subseção que ficou.
  const secoes: Secao[] = []
  for (let i = dentro.length - 1; i >= 0; i--) {
    const secao = dentro[i]
    const abreSubsecao = secoes.length > 0 && secoes[0].nivel > secao.nivel
    if (secao.paragrafos.length > 0 || abreSubsecao) secoes.unshift(secao)
  }

  return { introducao, secoes }
}
