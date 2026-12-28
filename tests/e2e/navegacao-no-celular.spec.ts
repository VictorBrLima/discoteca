// A navegação do celular (decisão 0093): o que fica por cima do quê só um
// navegador de verdade calcula.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

test.use({ viewport: { width: 390, height: 844 } })

test('a busca aberta cobre a tela, e fechada devolve a página e a barra', async ({
  page,
}) => {
  await trocarRede(page)
  await page.goto('/')
  const barra = page.getByRole('navigation', { name: 'Principal' })
  const lupa = barra.getByRole('link', { name: 'Buscar' })
  await lupa.click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Buscar' }),
  ).toBeVisible()
  await lupa.click()
  const campo = page.getByRole('combobox')
  await expect(campo).toBeFocused()
  // Quem está no lugar da barra agora é a busca.
  const naBarra = () =>
    page.evaluate(
      `!!document.elementFromPoint(195, 820).closest('nav[aria-label="Principal"]')`,
    )
  expect(await naBarra()).toBe(false)
  await campo.fill('radiohead')
  await expect(page.getByRole('option').first()).toBeVisible()

  await page.getByRole('button', { name: 'Fechar a busca' }).click()
  expect(await naBarra()).toBe(true)
})

test('o campo do Buscar fica à vista com a página rolada', async ({ page }) => {
  await trocarRede(page)
  await page.goto('/explorar')
  await page.getByRole('button', { name: 'Décadas', exact: true }).click()
  await expect(
    page.getByRole('heading', { level: 2, name: 'Décadas' }),
  ).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('combobox')).toBeInViewport({ ratio: 1 })
})
