// Do Álbum à Biblioteca e ao Início: o que se registra num lugar aparece nos
// outros, e a tela volta como estava.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const ALBUM = '/#/album/b1392450-e666-3926-a536-22c65f834433'

test('Quero ouvir aparece no Início e na Biblioteca, e o filtro sobrevive ao Voltar', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.goto(ALBUM)
  await page
    .getByRole('button', { name: 'Marcar situação de OK Computer' })
    .click()
  await page.getByRole('menuitemradio', { name: 'Quero ouvir' }).click()

  await page.getByRole('link', { name: 'Discoteca, Início' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Quero ouvir' })
      .getByRole('link', { name: 'OK Computer Radiohead · 1997' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Biblioteca', exact: true }).click()
  await page.getByRole('button', { name: 'Quero ouvir, 1' }).click()
  await page.getByRole('button', { name: 'Lista', exact: true }).click()
  await page
    .getByRole('list', { name: 'Discos' })
    .getByRole('link', { name: /^OK Computer/ })
    .click()
  await page.getByRole('button', { name: 'Voltar para Biblioteca' }).click()
  await expect(page).toHaveURL(/#\/biblioteca\?situacao=quero-ouvir$/)
  await expect(
    page.getByRole('button', { name: 'Quero ouvir, 1' }),
  ).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Lista', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  expect(semResposta).toEqual([])
})
