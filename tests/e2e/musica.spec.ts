// As músicas na busca (F1-15): da música ao ♥, no álbum original.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

test('da música ao ♥, com a faixa à vista no álbum', async ({ page }) => {
  const semResposta = await trocarRede(page)
  await page.goto('/')

  const campo = page.getByRole('combobox', {
    name: 'Buscar artistas, álbuns e músicas',
  })
  await campo.fill('karma police')
  await page
    .getByRole('option', {
      name: 'Karma Police, Música • OK Computer • Radiohead',
    })
    .click()

  await expect(
    page.getByRole('heading', { level: 1, name: 'OK Computer' }),
  ).toBeVisible()
  const coracao = page.getByRole('button', { name: 'Favoritar Karma Police' })
  await expect(coracao).toBeInViewport()
  await coracao.click()

  // Com o ♥, ela passa a ser um item do usuário na busca.
  await campo.click()
  await campo.fill('karma')
  await expect(page.getByRole('option').first()).toHaveAccessibleName(
    'Karma Police, Música • OK Computer • Radiohead, nas suas favoritas',
  )
  expect(semResposta).toEqual([])
})
