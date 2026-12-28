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

  // Sem listas, Pôr numa lista abre no campo do nome, e criar já põe a faixa.
  const porNumaLista = async (faixa: string) => {
    await faixas
      .getByRole('button', { name: `Mais opções de ${faixa}` })
      .click()
    await page.getByRole('button', { name: 'Pôr numa lista' }).click()
  }
  await porNumaLista('Let Down')
  await page.keyboard.type('Calmas')
  // Quem tem o foco no instante em que a lista toma o lugar do campo: se for o
  // body, mesmo por alguns milissegundos, um Esc ali se perde.
  const focoNaTroca = page.evaluate<boolean>(`new Promise((responder) => {
    const vigia = new MutationObserver(() => {
      const painel = document.querySelector('[role="dialog"]')
      if (!painel?.querySelector('input[type="checkbox"]')) return
      vigia.disconnect()
      responder(painel.contains(document.activeElement))
    })
    vigia.observe(document.body, { subtree: true, childList: true })
  })`)
  await page.keyboard.press('Enter')
  const painel = page.getByRole('dialog', { name: 'Listas de Let Down' })
  await expect(painel.getByRole('checkbox', { name: 'Calmas' })).toBeChecked()
  expect(await focoNaTroca).toBe(true)
  await page.keyboard.press('Escape')
  await expect(painel).toBeHidden()

  // Lift só existe na edição especial, que fica guardada com ela.
  await page
    .getByRole('combobox', { name: 'Edição exibida' })
    .selectOption({ label: 'Edição especial (digital, 2017), 23 faixas' })
  await faixas.getByRole('button', { name: 'Favoritar Lift' }).click()
  await porNumaLista('Lift')
  await page.getByRole('checkbox', { name: 'Calmas' }).click()
  await expect(
    faixas.getByRole('listitem').filter({ hasText: 'Lift' }),
  ).toContainText('Numa lista')
  await page.keyboard.press('Escape')

  await page.getByRole('link', { name: 'Biblioteca' }).click()
  await page.getByRole('tab', { name: 'Músicas' }).click()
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
  await expect(page.getByRole('button', { name: 'Nova lista' })).toBeVisible()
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

test('uma lista nova abre na edição: buscar, pôr e arrastar', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.goto('/listas')
  await page.getByRole('button', { name: 'Nova lista' }).click()
  await page.keyboard.type('Calmas')
  await page.keyboard.press('Enter')
  const painel = page.getByRole('region', { name: 'Adicionar músicas' })
  await expect(painel.getByRole('searchbox')).toBeFocused()

  // Da busca: a posição e o disco vêm da edição.
  await page.keyboard.type('karma police')
  const karma = painel.getByRole('button', { name: 'Karma Police na lista' })
  await karma.first().click()
  await expect(karma.first()).toHaveAttribute('aria-pressed', 'true')
  const linhas = page
    .getByRole('list', { name: 'Faixas da lista' })
    .getByRole('listitem')
  await expect(linhas).toHaveCount(1)
  await expect(linhas).toContainText('OK Computer')

  // Do nome do disco, as faixas dele (decisão 0078).
  await painel.getByRole('searchbox').fill('ok computer')
  await painel.getByRole('button', { name: 'Airbag na lista' }).click()
  await expect(linhas).toHaveCount(2)
  await painel.getByRole('button', { name: 'Pronto' }).click()
  await expect(painel).toBeHidden()

  const alca = page.getByRole('button', { name: 'Mudar Airbag de lugar' })
  const de = (await alca.boundingBox())!
  // Um toque sem arrastar abre o menu; Esc o fecha.
  await alca.click()
  await expect(page.getByRole('menuitem', { name: 'Subir' })).toBeFocused()
  await page.keyboard.press('Escape')
  await page.mouse.move(de.x + 20, de.y + 20)
  await page.mouse.down()
  await page.mouse.move(de.x + 20, de.y - 60, { steps: 6 })
  await page.mouse.up()
  await expect(linhas.first()).toContainText('Airbag')
  // Soltar a linha não abre o menu da alça.
  await expect(page.getByRole('menu')).toBeHidden()
  await page.reload()
  await expect(linhas.first()).toContainText('Airbag')
  // Recarregar não abre o painel de novo.
  await expect(painel).toBeHidden()
  expect(semResposta).toEqual([])
})

test('no celular, a folha de adicionar sobe do pé e fecha em Pronto', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await trocarRede(page)
  await page.goto('/listas')
  await page.getByRole('button', { name: 'Nova lista' }).click()
  await page.keyboard.type('Calmas')
  await page.keyboard.press('Enter')
  const folha = page.getByRole('dialog', { name: 'Adicionar músicas' })
  await folha.getByRole('searchbox').fill('karma police')
  await folha
    .getByRole('button', { name: 'Karma Police na lista' })
    .first()
    .click()
  await folha.getByRole('button', { name: 'Pronto' }).click()
  await expect(folha).toBeHidden()
  await expect(
    page.getByRole('list', { name: 'Faixas da lista' }).getByRole('listitem'),
  ).toHaveCount(1)
})
