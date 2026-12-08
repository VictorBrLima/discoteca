// Grava respostas reais das APIs como fixtures de teste (CODING_STANDARDS.md,
// "Fixtures são respostas gravadas"). A rede, o disco e o relógio chegam
// como dependências: a linha de comando é scripts/gravar-fixture.mjs.

export const UA = 'Discoteca/0.1 (https://github.com/VictorBrLima/discoteca)'

/** Entre um pedido e o seguinte, para respeitar 1 req/s do MusicBrainz. */
const INTERVALO = 1100
const TENTATIVAS = 4

export interface Dependencias {
  obter: (url: string, init?: RequestInit) => Promise<Response>
  escrever: (caminho: string, texto: string) => Promise<void>
  esperar: (ms: number) => Promise<void>
}

const temporario = (status: number) => status === 429 || status >= 500

async function baixar(url: string, deps: Dependencias): Promise<string> {
  for (let tentativa = 1; ; tentativa++) {
    const resposta = await deps.obter(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    })
    if (resposta.ok) return resposta.text()
    if (!temporario(resposta.status) || tentativa === TENTATIVAS)
      throw new Error(`HTTP ${resposta.status} em ${url}`)
    await deps.esperar(3000 * tentativa)
  }
}

/**
 * Baixa cada URL e grava a resposta como veio, sem reformatar (o
 * .prettierignore deixa tests/fixtures de fora). Resposta que não é JSON
 * não é gravada.
 */
export async function gravarFixtures(
  pedidos: ReadonlyArray<{ url: string; arquivo: string }>,
  deps: Dependencias,
): Promise<void> {
  for (const [i, { url, arquivo }] of pedidos.entries()) {
    if (i > 0) await deps.esperar(INTERVALO)
    const texto = await baixar(url, deps)
    try {
      JSON.parse(texto)
    } catch {
      throw new Error(`a resposta de ${url} não é JSON`)
    }
    await deps.escrever(arquivo, texto)
  }
}
