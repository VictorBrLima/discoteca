// O fluxo completo da Fase 1, do campo de busca ao Início. Só a rede é
// trocada, pelas respostas gravadas; um endereço sem resposta faz falhar.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'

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
  await page.getByRole('tab', { name: 'Jornada', exact: true }).click()
  const daVez = page.getByRole('region', { name: 'Pablo Honey' })
  await daVez.getByRole('button', { name: 'Registrar escuta' }).click()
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
    inicio.getByRole('button', { name: 'Escutar The Bends', exact: true }),
  ).toBeVisible()

  // O registro fica no navegador: recarregar não perde nada.
  await page.reload()
  await expect(inicio.getByText('1995 · Disco 2 de 9')).toBeVisible()
  expect(semResposta).toEqual([])
})

// Decisão 0108: um nome longo não estica o cartão nem desalinha os botões.
test('um disco de nome longo ocupa duas linhas no Início', async ({ page }) => {
  await trocarRede(page)
  const longo =
    'Transmissões de uma cidade à beira-mar, ou a longa e improvável história de como a gente atravessou o inverno sem perder a coragem nem a canção'
  const trocarNome = (
    daqui: (url: URL) => boolean,
    arquivo: string,
    de: string,
    para: string,
  ) =>
    page.route(daqui, (rota) =>
      rota.fulfill({
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: readFileSync(
          new URL(`../fixtures/${arquivo}`, import.meta.url),
          'utf8',
        ).replaceAll(JSON.stringify(de), JSON.stringify(para)),
      }),
    )
  await trocarNome(
    (url) =>
      url.pathname === '/ws/2/release-group' &&
      url.searchParams.get('artist') === RADIOHEAD &&
      url.searchParams.get('offset') === '0',
    'musicbrainz/discografia-radiohead.json',
    'Pablo Honey',
    longo,
  )
  await trocarNome(
    (url) =>
      url.hostname === 'itunes.apple.com' &&
      url.pathname === '/lookup' &&
      url.searchParams.get('entity') !== 'song',
    'apple/discos-alberto-salgado.json',
    'Além do Quintal',
    'Quintal',
  )
  // O segundo é o Alberto Salgado, com os discos da Apple.
  for (const artista of [RADIOHEAD, '68b2a83f-6a7c-4a90-bee8-028784ab59c9']) {
    await page.goto(`/artista/${artista}`)
    await page.getByRole('button', { name: 'Começar jornada' }).click()
    await expect(
      page.getByRole('complementary', { name: 'Sua jornada' }),
    ).toBeVisible()
  }

  await page.goto('/')
  const inicio = page.getByRole('region', { name: 'Continue sua jornada' })
  const altura = async (nome: string) => {
    const titulo = inicio.getByRole('link', { name: nome, exact: true })
    await expect(titulo).toBeVisible()
    return (await titulo.boundingBox())!.height
  }
  expect((await altura(longo)) / (await altura('Quintal'))).toBeCloseTo(2, 1)

  const escutar = inicio
    .getByRole('button', { name: /^Escutar/ })
    // O do disco da Apple é um link.
    .or(inicio.getByRole('link', { name: /^Escutar/ }))
  await expect(escutar).toHaveCount(2)
  const [um, outro] = await escutar.all()
  expect((await um!.boundingBox())!.y).toBeCloseTo(
    (await outro!.boundingBox())!.y,
    0,
  )
})

// Fase 4: a aba Carreira lê os prêmios (Wikidata) e as participações
// (MusicBrainz); o estudo fica trancado até completar a jornada.
test('a aba Carreira mostra prêmios, participações e o estudo trancado', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.goto('/artista/a74b1b7f-71a5-4011-9441-d0b5e4122711/carreira')

  const premios = page.getByRole('region', { name: 'Prêmios da carreira' })
  await expect(premios.getByText('Rock and Roll Hall of Fame')).toBeVisible()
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
