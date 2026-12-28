// @vitest-environment node
// Os scripts rodam direto no Node, que só apaga a tipagem: todo import entre
// arquivos .ts precisa da extensão, inclusive nos arquivos de src/dominio
// que os scripts importam. O Vitest resolve imports sem extensão e não pega
// a falha; este teste carrega cada módulo num processo node de verdade.

import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

/** Os módulos dos scripts; os .mjs não entram porque vão à rede ao carregar. */
const MODULOS = [
  'scripts/rede.ts',
  'scripts/fixture/gravar.ts',
  'scripts/explorar/coletar.ts',
  'scripts/indice/montar.ts',
  'scripts/indice/gerar.ts',
]

function carregarNoNode(caminho: string): string {
  const endereco = pathToFileURL(resolve(caminho)).href
  return execFileSync(
    process.execPath,
    ['-e', `import(${JSON.stringify(endereco)}).then(() => console.log('ok'))`],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim()
}

describe('scripts no Node', () => {
  it.each(MODULOS)('%s carrega sem o Vitest', (caminho) => {
    expect(carregarNoNode(caminho)).toBe('ok')
  })
})
