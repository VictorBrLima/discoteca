// Do campo à página de resultados e de volta (decisão 0103).
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

test('Enter abre tudo sobre o que se escreveu', async ({ page }) => {
  const semResposta = await trocarRede(page)
  await page.goto('/')
  const campo = page.getByRole('combobox', {
    name: 'Buscar artistas, álbuns e músicas',
  })
  await campo.fill('radiohead')
  await expect(page.getByRole('option').first()).toHaveAccessibleName(
    /^Radiohead, Artista/,
  )
  await campo.press('Enter')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Resultados para “radiohead”',
    }),
  ).toBeFocused()
  const discos = page.getByRole('region', { name: 'Discos' })
  await expect(discos.getByRole('link', { name: /^Pablo Honey/ })).toBeVisible()

  // O ♥ se dá daqui mesmo.
  const coracao = page.getByRole('button', { name: 'Favoritar Karma Police' })
  await coracao.click()
  await expect(
    page.getByText('Karma Police está nas suas favoritas.'),
  ).toBeVisible()
  await expect(coracao).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Discos', exact: true }).click()
  await expect(page).toHaveURL(/tipo=discos/)
  await page
    .getByRole('main')
    .getByRole('link', { name: /^OK Computer/ })
    .first()
    .click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'OK Computer' }),
  ).toBeVisible()
  await expect(campo).toHaveValue('')
  await page.goBack()
  await expect(campo).toHaveValue('radiohead')
  expect(semResposta).toEqual([])
})
