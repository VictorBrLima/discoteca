// Junta scripts/funcao-catalogo/entrada.ts e os módulos do app que ela usa num
// arquivo só, para colar no painel do Supabase.
//   npm run gerar-funcao
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

const AVISO = `// Gerado por \`npm run gerar-funcao\`: não edite aqui. O código está em
// scripts/funcao-catalogo/ e src/api/pacote.ts.
`

export const ARQUIVO = fileURLToPath(
  new URL(
    '../../supabase/functions/atualizar-catalogo/index.ts',
    import.meta.url,
  ),
)

export async function gerar(): Promise<string> {
  const pacote = await rolldown({
    input: fileURLToPath(new URL('./entrada.ts', import.meta.url)),
    platform: 'neutral',
  })
  const { output } = await pacote.generate({ format: 'esm' })
  await pacote.close()
  // O editor do painel confere os tipos: o que sai daqui é JavaScript.
  return `${AVISO}// @ts-nocheck\n${output[0].code}`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(ARQUIVO, await gerar())
  console.log(`Gravado: ${ARQUIVO}`)
}
