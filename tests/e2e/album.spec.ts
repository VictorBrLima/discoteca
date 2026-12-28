// A página do álbum: a edição, a nota, a escuta e o ♥ das faixas, que ficam
// guardados, e a faixa do endereço, que só um navegador de verdade rola.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const ALBUM = '/album/b1392450-e666-3926-a536-22c65f834433'
const LINK_2016 = 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE'
const LINK_OKNOTOK = 'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ'
const LIFT = 'd48778df-68a1-43ed-a4e0-b82f09bccf86'

test('edição, nota, escuta e ♥ ficam guardados ao recarregar', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.addInitScript(() =>
    localStorage.setItem('discoteca-ouvir', 'Spotify'),
  )
  await page.goto(ALBUM)
  const ouvir = page.getByRole('link', {
    name: 'Escutar no Spotify: OK Computer',
  })
  const edicao = page.getByRole('combobox', { name: 'Edição exibida' })
  const faixas = page.getByRole('region', { name: 'Faixas' })
  const nota = page.getByRole('slider', { name: 'Sua nota' })
  await expect(ouvir).toHaveAttribute('href', LINK_2016)
  await expect(faixas.getByRole('listitem')).toHaveCount(12)

  // Um ♥ na original, e o mesmo na edição especial, que tem a gravação.
  const letDown = faixas.getByRole('button', { name: 'Favoritar Let Down' })
  await letDown.click()
  await expect(letDown).toHaveAttribute('aria-pressed', 'true')
  await edicao.selectOption({
    label: 'Edição especial (digital, 2017), 23 faixas',
  })
  await expect(ouvir).toHaveAttribute('href', LINK_OKNOTOK)
  // A edição longa rola por dentro, com dez faixas à vista (decisão 0079).
  const linhas = faixas.getByRole('listitem')
  await expect(linhas).toHaveCount(23)
  expect((await faixas.boundingBox())?.height).toBeLessThan(700)
  await expect(linhas.nth(9)).toBeInViewport({ ratio: 0.9 })
  await expect(linhas.nth(11)).not.toBeInViewport()
  await linhas.last().scrollIntoViewIfNeeded()
  await expect(linhas.last()).toBeInViewport({ ratio: 0.9 })
  await expect(linhas.first()).not.toBeInViewport()

  await nota.focus()
  await page.keyboard.press('End')
  await expect(nota).toHaveAttribute('aria-valuetext', '5 de 5 estrelas')

  await page
    .getByRole('button', { name: 'Marcar situação de OK Computer' })
    .click()
  await page.getByRole('menuitem', { name: /^Ouvido/ }).click()
  await page
    .getByRole('dialog', { name: 'Registrar escuta' })
    .getByRole('button', { name: 'Salvar escuta' })
    .click()
  await expect(
    page.getByRole('button', { name: 'Situação de OK Computer: Ouvido' }),
  ).toBeVisible()
  // A primeira escuta abre a crítica, que continua aberta ao recarregar.
  const voceECritica = page.getByRole('heading', { name: 'Você × crítica' })
  await expect(voceECritica).toBeVisible()

  await page.reload()
  await expect(voceECritica).toBeVisible()
  await expect(ouvir).toHaveAttribute('href', LINK_OKNOTOK)
  await expect(letDown).toHaveAttribute('aria-pressed', 'true')

  // Dali ao estudo completo, e de volta ao álbum.
  await page
    .getByRole('region', { name: 'Na época' })
    .getByRole('link', { name: 'Ler o estudo completo' })
    .click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Sobre OK Computer' }),
  ).toBeFocused()
  await page.getByRole('link', { name: /Wikipedia/ }).waitFor()
  await page
    .getByRole('button', { name: /Voltar/ })
    .first()
    .click()

  await page.getByRole('tab', { name: 'Sua escuta' }).click()
  await expect(nota).toHaveAttribute('aria-valuetext', '5 de 5 estrelas')
  await expect(
    page.getByRole('region', { name: 'Suas escutas' }).getByRole('listitem'),
  ).toHaveCount(1)
  expect(semResposta).toEqual([])
})

for (const [tela, viewport] of [
  ['computador', { width: 1440, height: 900 }],
  ['celular', { width: 390, height: 844 }],
] as const)
  test(`?faixa= abre com a faixa à vista, no ${tela}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const semResposta = await trocarRede(page)
    await page.goto(
      `${ALBUM}?edicao=d7881c68-914a-4da3-8a7d-be89f0201307&faixa=${LIFT}`,
    )
    const faixa = page.locator('li[aria-current="true"]')
    await expect(faixa).toContainText('Lift')
    await expect(faixa).toBeInViewport({ ratio: 1 })
    expect(semResposta).toEqual([])
  })

test('no celular, o aviso da escuta salva não cobre Sua nota', async ({
  page,
}) => {
  // Nesta altura, Sua nota começa bem embaixo do aviso.
  await page.setViewportSize({ width: 390, height: 932 })
  await trocarRede(page)
  await page.goto('./album/b1392450-e666-3926-a536-22c65f834433')
  const registrar = async (situacao: RegExp, item: RegExp, dialogo: string) => {
    await page.getByRole('button', { name: situacao }).click()
    await page.getByRole('menuitem', { name: item }).click()
    const janela = page.getByRole('dialog', { name: dialogo })
    await janela.getByRole('slider').press('End')
    await janela.getByRole('button', { name: 'Salvar escuta' }).click()
    await expect(janela).toBeHidden()
  }
  await registrar(
    /^Marcar situação de OK Computer/,
    /^Ouvido/,
    'Registrar escuta',
  )
  await page.reload()
  await page.getByRole('tab', { name: 'Sua escuta' }).click()
  await page.evaluate('window.scrollTo(0, 0)')
  await registrar(/^Situação de OK Computer/, /reescuta/i, 'Registrar reescuta')

  const aviso = page.getByRole('status').getByText(/^Reescuta de OK Computer/)
  await expect(aviso).toBeVisible()
  const estrelas = page.getByRole('slider', { name: 'Sua nota' })
  await expect
    .poll(async () => {
      const cobre = (await aviso.boundingBox())?.y ?? 0
      const nota = await estrelas.boundingBox()
      return nota !== null && nota.y > 0 && nota.y + nota.height < cobre
    })
    .toBe(true)
})

for (const [onde, width] of [
  ['celular', 390],
  ['computador', 1280],
] as const)
  test(`no ${onde}, o Escutar abre a lista e depois lembra o serviço`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await trocarRede(page)
    // O link abre fora do app: aqui, basta não ir à rede.
    await page
      .context()
      .route(/deezer\.com/, (rota) => rota.fulfill({ body: '' }))
    await page.goto(ALBUM)
    const escutar = page.getByRole('button', {
      name: 'Escutar OK Computer',
      exact: true,
    })
    await escutar.click()
    const lista = page.getByRole('dialog', { name: 'Escutar OK Computer' })
    await expect(lista.getByRole('link', { name: /Tidal/ })).toBeHidden()
    await lista.getByText(/^Mais \d+:/).click()
    await expect(lista.getByRole('link', { name: /Tidal/ })).toBeVisible()
    await lista.getByRole('link', { name: 'Escutar no Deezer' }).click()
    await expect(lista).toBeHidden()
    await expect(
      page.getByRole('button', { name: 'Escutar OK Computer em outro lugar' }),
    ).toBeFocused()

    await page.reload()
    await expect(
      page.getByRole('link', { name: 'Escutar no Deezer: OK Computer' }),
    ).toBeInViewport()
    await expect(escutar).toHaveCount(0)
    await page
      .getByRole('button', { name: 'Escutar OK Computer em outro lugar' })
      .click()
    await expect(lista.getByText('No botão')).toBeVisible()
  })
