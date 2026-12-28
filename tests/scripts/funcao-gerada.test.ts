// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { ARQUIVO, gerar } from '../../scripts/funcao-catalogo/gerar.ts'

it('a função atualizar-catalogo do painel está em dia; senão, npm run gerar-funcao', async () => {
  expect(readFileSync(ARQUIVO, 'utf8')).toBe(await gerar())
})
