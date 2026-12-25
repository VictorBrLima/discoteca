// Ouvindo agora em tela fixa (decisão 0048): no computador, só as faixas rolam.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

test('a página fica parada e só a lista de faixas rola', async ({ page }) => {
  const semResposta = await trocarRede(page)
  await page.setViewportSize({ width: 1366, height: 700 })
  await page.goto('/#/ouvindo/b1392450-e666-3926-a536-22c65f834433')
  const faixas = page.getByRole('region', { name: 'Faixas' })
  const ultima = faixas.getByRole('listitem').last()
  await expect(ultima).not.toBeInViewport()

  const titulo = page.getByRole('heading', { level: 1 })
  // Sua nota entra depois das faixas numa máquina lenta e encolhe a capa: só
  // com ela na tela a posição do título é a final.
  await expect(page.getByRole('slider', { name: 'Sua nota' })).toBeVisible()
  const antes = await titulo.boundingBox()
  await ultima.scrollIntoViewIfNeeded()
  await expect(ultima).toBeInViewport({ ratio: 0.99 })
  expect(await titulo.boundingBox()).toEqual(antes)
  for (const fixo of [
    titulo,
    page.getByRole('slider', { name: 'Sua nota' }),
    page.getByRole('button', { name: 'Registrar escuta' }),
  ])
    await expect(fixo).toBeInViewport({ ratio: 0.99 })
  expect(semResposta).toEqual([])
})
