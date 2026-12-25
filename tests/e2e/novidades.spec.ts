import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'

/** O arquivo que o job diário gera (decisão 0035), com um disco no Brasil. */
const EM_ALTA_POR_PAIS = {
  geradoEm: '2026-12-22T09:00:00.000Z',
  paises: [
    {
      codigo: 'br',
      nome: 'Brasil',
      albuns: [
        {
          posicao: 1,
          albumId: 'b1392450-e666-3926-a536-22c65f834433',
          titulo: 'OK Computer',
          artista: 'Radiohead',
          artistaId: RADIOHEAD,
        },
      ],
    },
  ],
}

test('seguir um artista e vê-lo nas Novidades, com o Em alta do Brasil', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.route('**/dados/em-alta.json', (rota) =>
    rota.fulfill({ json: EM_ALTA_POR_PAIS }),
  )
  await page.goto(`/#/artista/${RADIOHEAD}`)
  const seguir = page.getByRole('button', { name: 'Seguir', exact: true })
  await seguir.click()
  await expect(
    page.getByRole('button', { name: 'Seguindo', exact: true }),
  ).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: 'Ver as novidades' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Novidades' }),
  ).toBeVisible()
  const seguidos = page.getByRole('region', {
    name: 'Artistas que você segue',
  })
  await expect(seguidos.getByRole('link', { name: 'Radiohead' })).toBeVisible()

  const emAlta = page.getByRole('region', { name: 'Em alta' })
  await emAlta.getByRole('button', { name: 'Brasil' }).click()
  await expect(emAlta.getByRole('link', { name: 'OK Computer' })).toBeVisible()
  await expect(emAlta.getByText(/Atualizado em 22 de dezembro/)).toBeVisible()
  expect(semResposta).toEqual([])
})
