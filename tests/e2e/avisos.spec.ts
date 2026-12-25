import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'

/** AAAA-MM-DD de dois dias atrás, no fuso do navegador. */
function haDoisDias(): string {
  const d = new Date()
  d.setDate(d.getDate() - 2)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

test('um disco novo de quem você segue aparece no Início e nas Novidades', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  // Os lançamentos dos artistas seguidos: um disco de dois dias atrás.
  await page.route(
    (url) =>
      url.pathname === '/ws/2/release-group' &&
      (url.searchParams.get('query') ?? '').startsWith('arid:'),
    (rota) =>
      rota.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        json: {
          count: 1,
          'release-groups': [
            {
              id: 'f0000000-0000-4000-8000-000000000001',
              title: 'Disco de Teste',
              score: 100,
              'primary-type': 'Album',
              'first-release-date': haDoisDias(),
              'artist-credit': [
                {
                  name: 'Radiohead',
                  artist: { id: RADIOHEAD, name: 'Radiohead' },
                },
              ],
            },
          ],
        },
      }),
  )
  await page.goto(`/#/artista/${RADIOHEAD}`)
  const seguir = page.getByRole('button', { name: 'Seguir', exact: true })
  await seguir.click()
  await expect(
    page.getByRole('button', { name: 'Seguindo', exact: true }),
  ).toBeVisible()

  await page.goto('/')
  // A conferência roda alguns segundos depois de abrir.
  const link = page.getByRole('link', {
    name: 'Ver as novidades, 1 disco novo',
  })
  await expect(link).toBeVisible({ timeout: 15_000 })
  await link.click()
  const desde = page.getByRole('region', {
    name: 'Saiu desde sua última visita',
  })
  await expect(
    desde.getByRole('link', { name: 'Disco de Teste' }),
  ).toBeVisible()

  // Visto, o selo some do Início.
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: 'Ver as novidades', exact: true }),
  ).toBeVisible()
  expect(semResposta).toEqual([])
})
