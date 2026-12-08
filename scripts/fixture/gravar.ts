// Grava respostas reais das APIs como fixtures de teste (CODING_STANDARDS.md,
// "Fixtures são respostas gravadas"). A rede, o disco e o relógio chegam
// como dependências: a linha de comando é scripts/gravar-fixture.mjs.

import { baixarTexto, RespostaNaoJson, type Rede } from '../rede.ts'

export { UA } from '../rede.ts'

/** Entre um pedido e o seguinte, para respeitar 1 req/s do MusicBrainz. */
const INTERVALO = 1100

export interface Dependencias extends Rede {
  escrever: (caminho: string, texto: string) => Promise<void>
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
    const texto = await baixarTexto(url, deps)
    try {
      JSON.parse(texto)
    } catch {
      throw new RespostaNaoJson(url)
    }
    await deps.escrever(arquivo, texto)
  }
}
