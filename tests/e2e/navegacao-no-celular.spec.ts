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

test('do Início ao Ouvindo agora, com as telas do celular', async ({
  page,
}) => {
  await trocarRede(page)
  await page.goto('/artista/a74b1b7f-71a5-4011-9441-d0b5e4122711')
  await page.getByRole('button', { name: 'Começar jornada' }).click()
  await page.getByRole('link', { name: 'Início', exact: true }).last().click()

  // A capa encosta nas bordas e no topo.
  const capa = page.locator('section.faixa a[aria-hidden]').first()
  await expect(capa).toBeVisible()
  const caixa = await capa.boundingBox()
  expect(caixa).toMatchObject({ x: 0, width: 390 })
  expect(Math.round(caixa!.y)).toBe(65)
  await page.getByRole('link', { name: 'Radiohead', exact: true }).click()

  // Na aba Jornada, os vizinhos saem pelas bordas sem alargar a página.
  await page.getByRole('tab', { name: 'Jornada' }).click()
  const vez = page.getByRole('region', { name: 'Pablo Honey' })
  await expect(
    vez.getByRole('link', { name: 'Disco próximo: The Bends' }),
  ).toBeVisible()
  await expect(
    vez.getByRole('button', { name: 'Registrar escuta' }),
  ).toBeVisible()
  expect(
    await page.evaluate('document.documentElement.scrollWidth'),
  ).toBeLessThanOrEqual(390)

  // Em Ouvindo agora, o Registrar fica logo acima da barra.
  await page.goto('/ouvindo/b1392450-e666-3926-a536-22c65f834433')
  const registrar = page
    .getByRole('main')
    .getByRole('button', { name: 'Registrar escuta' })
  await expect(registrar).toBeInViewport({ ratio: 1 })
  await expect(page.getByText('Airbag')).toBeInViewport({ ratio: 1 })
})

test('na jornada do disco, do vizinho aparece só a capa, sem seta por cima', async ({
  page,
}) => {
  await trocarRede(page)
  await page.goto('/artista/a74b1b7f-71a5-4011-9441-d0b5e4122711')
  await page.getByRole('button', { name: 'Começar jornada' }).click()
  // Só depois de guardada a jornada.
  await expect(
    page.getByRole('button', { name: 'Começar jornada' }),
  ).toHaveCount(0)
  await page.goto('/album/b1392450-e666-3926-a536-22c65f834433')
  const jornada = page.getByRole('navigation', { name: /^Jornada de/ })
  await jornada.scrollIntoViewIfNeeded()
  await expect(jornada.getByText('OK Computer')).toBeInViewport({ ratio: 1 })
  await expect(jornada.getByText('Kid A')).not.toBeInViewport()
  await expect(
    jornada.getByRole('button', { name: 'Próximos discos' }),
  ).toBeHidden()
})
