// As coleções de faixas: do + no álbum à lista, com a cópia na área de
// transferência do navegador, o Desfazer e a volta à edição guardada.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

const ALBUM = '/album/b1392450-e666-3926-a536-22c65f834433'

test('do + à lista: copiar, abrir a faixa, apagar e desfazer', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const semResposta = await trocarRede(page)
  // O Windows guarda a quebra de linha como \r\n.
  const copiado = async () =>
    (await page.evaluate<string>('navigator.clipboard.readText()')).replaceAll(
      '\r\n',
      '\n',
    )
  await page.goto(ALBUM)
  const faixas = page.getByRole('region', { name: 'Faixas' })

  // Sem listas, o + abre no campo do nome, e criar já põe a faixa.
  await faixas.getByRole('button', { name: 'Listas de Let Down' }).click()
  await page.keyboard.type('Calmas')
  await page.keyboard.press('Enter')
  const painel = page.getByRole('dialog', { name: 'Listas de Let Down' })
  await expect(painel.getByRole('checkbox', { name: 'Calmas' })).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(painel).toBeHidden()

  // Lift só existe na edição especial, que fica guardada com ela.
  await page
    .getByRole('combobox', { name: 'Edição exibida' })
    .selectOption({ label: 'Edição especial (digital, 2017), 23 faixas' })
  await faixas.getByRole('button', { name: 'Ver as 23 faixas' }).click()
  await faixas.getByRole('button', { name: 'Favoritar Lift' }).click()
  await faixas.getByRole('button', { name: 'Listas de Lift' }).click()
  await page.getByRole('checkbox', { name: 'Calmas' }).click()
  await expect(
    faixas.getByRole('button', { name: 'Listas de Lift: 1 lista' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('link', { name: 'Minhas Músicas' }).click()
  await expect(page.getByText('1 faixa de 1 artista')).toBeVisible()
  await page.getByRole('button', { name: 'Copiar' }).click()
  await expect(page.getByText('1 faixa copiada.')).toBeVisible()
  expect(await copiado()).toBe('Radiohead — Lift')

  await page.getByRole('tab', { name: 'Listas' }).click()
  await page.getByRole('link', { name: /^Calmas/ }).click()
  const daLista = page.getByRole('list', { name: 'Faixas da lista' })
  await expect(daLista.getByRole('listitem')).toHaveCount(2)
  await page.getByRole('button', { name: 'Copiar' }).click()
  await expect(page.getByText('2 faixas copiadas.')).toBeVisible()
  expect(await copiado()).toBe('Radiohead — Let Down\nRadiohead — Lift')

  // A faixa abre o álbum na edição guardada, destacada e à vista.
  await daLista.getByRole('link', { name: /^Lift/ }).click()
  const destacada = page.locator('li[aria-current="true"]')
  await expect(destacada).toContainText('Lift')
  await expect(destacada).toBeInViewport({ ratio: 1 })
  await page.goBack()

  await page.getByRole('button', { name: 'Apagar lista' }).click()
  await expect(
    page.getByRole('button', { name: 'Nova lista de músicas' }),
  ).toBeVisible()
  await page.keyboard.press('Control+z')
  await expect(page.getByRole('link', { name: /^Calmas/ })).toContainText(
    '2 faixas',
  )

  // Tudo fica no navegador: recarregar não perde nada.
  await page.reload()
  await page.getByRole('link', { name: /^Calmas/ }).click()
  await expect(daLista.getByRole('listitem')).toHaveCount(2)
  expect(semResposta).toEqual([])
})
