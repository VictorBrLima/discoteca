// O fluxo completo da Fase 1, do campo de busca ao Início. Só a rede é
// trocada, pelas respostas gravadas; um endereço sem resposta faz falhar.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

test('da busca ao próximo disco, e de volta pelo Início', async ({ page }) => {
  const semResposta = await trocarRede(page)
  await page.goto('/')

  await page
    .getByRole('combobox', { name: 'Buscar artistas, álbuns e músicas' })
    .fill('radiohead')
  await page
    .getByRole('option', { name: /^Radiohead/ })
    .first()
    .click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Radiohead' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Começar jornada' }).click()
  await page.getByRole('link', { name: 'Ir para a jornada' }).click()
  const daVez = page.getByRole('region', { name: 'Pablo Honey' })
  await daVez.getByRole('button', { name: 'Marcar como ouvido' }).click()
  await page.getByRole('button', { name: 'Salvar escuta' }).click()

  await expect(page.getByRole('region', { name: 'The Bends' })).toBeVisible()
  await expect(
    page.getByRole('complementary', { name: 'Sua jornada' }),
  ).toContainText('Disco 2 de 9 · 1 ouvido')

  await page
    .getByRole('link', { name: /Discoteca/ })
    .first()
    .click()
  const inicio = page.getByRole('region', { name: 'Continue sua jornada' })
  await expect(
    inicio.getByRole('link', { name: 'The Bends', exact: true }),
  ).toBeVisible()
  await expect(
    inicio.getByRole('link', { name: /^Ouvir no Spotify/ }),
  ).toHaveAttribute('href', /^https:\/\/open\.spotify\.com\/album\//)

  // O registro fica no navegador: recarregar não perde nada.
  await page.reload()
  await expect(inicio.getByText('1994 · Disco 2 de 9')).toBeVisible()
  expect(semResposta).toEqual([])
})

// Fase 4: a aba Carreira lê os prêmios (Wikidata) e as participações
// (MusicBrainz); o estudo fica trancado até completar a jornada.
test('a aba Carreira mostra prêmios, participações e o estudo trancado', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.goto('/#/artista/a74b1b7f-71a5-4011-9441-d0b5e4122711/carreira')

  const premios = page.getByRole('region', { name: 'Prêmios da carreira' })
  await expect(
    premios.getByText('Grammy Award para álbum do ano').first(),
  ).toBeVisible()
  const participacoes = page.getByRole('region', { name: 'Participações' })
  await participacoes.getByRole('button', { name: /^Remixes, / }).click()
  await expect(
    participacoes.getByText(/Thom Yorke feat\. Radiohead/),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'O estudo abre ao completar a jornada' }),
  ).toBeVisible()
  expect(semResposta).toEqual([])
})

// Fase 5: as trilhas de gênero aparecem no Início, mesmo sem nada registrado.
test('do Início a uma trilha de gênero, começando-a', async ({ page }) => {
  const semResposta = await trocarRede(page)
  await page.goto('/')

  const trilhas = page.getByRole('region', { name: 'Trilhas de gênero' })
  await trilhas.getByRole('link', { name: /^Rock alternativo/ }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Rock alternativo' }),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Disco da vez' }).getByRole('heading', {
      name: 'Murmur',
    }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Começar a trilha' }).click()
  await expect(page.getByText('Trilha começada')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Trilha começada')).toBeVisible()
  expect(semResposta).toEqual([])
})
