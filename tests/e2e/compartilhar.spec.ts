// A imagem para compartilhar (decisão 0062), que só um navegador de verdade
// desenha, e o link de antes da decisão 0061.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const ALBUM = '/album/b1392450-e666-3926-a536-22c65f834433'

test('um link antigo abre o disco, que vira uma imagem de 1080 × 1350', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.goto(`/#${ALBUM}`)
  await expect(page).toHaveURL(ALBUM)
  await page.getByRole('button', { name: 'Compartilhar OK Computer' }).click()

  const dialogo = page.getByRole('dialog', { name: 'Compartilhar OK Computer' })
  await expect(
    dialogo.getByRole('img', { name: /^Imagem para compartilhar/ }),
  ).toBeVisible()
  const baixada = page.waitForEvent('download')
  await dialogo.getByRole('button', { name: 'Baixar imagem' }).click()
  const arquivo = await baixada
  expect(arquivo.suggestedFilename()).toBe('ok-computer.png')
  const png = readFileSync(await arquivo.path())
  // A largura e a altura, no cabeçalho do PNG.
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350])
  expect(semResposta).toEqual([])
})
