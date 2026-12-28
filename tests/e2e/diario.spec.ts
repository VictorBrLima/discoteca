// O Diário e a ida e volta do backup, com o arquivo de verdade: baixar, apagar
// a escuta e importar.
import { expect, test } from '@playwright/test'
import { trocarRede } from './rede.ts'

test('a escuta entra no Diário, sai no backup e volta na importação', async ({
  page,
}) => {
  const semResposta = await trocarRede(page)
  await page.goto('/ouvindo/b1392450-e666-3926-a536-22c65f834433')
  await page.getByRole('button', { name: 'Registrar escuta' }).click()
  await page.getByRole('button', { name: 'Salvar escuta' }).click()
  await page.getByRole('link', { name: 'Ver a crítica' }).click()
  await expect(
    page.getByRole('heading', { name: 'Você × crítica' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Diário' }).click()
  const editar = page.getByRole('button', {
    name: /^Editar a escuta de OK Computer/,
  })
  await expect(editar).toHaveCount(1)

  // O Perfil (Fase 2) já mostra a primeira escuta.
  const doTopo = async (opcao: string) => {
    await page.getByRole('button', { name: 'Perfil e configurações' }).click()
    await page.getByRole('menuitem', { name: opcao }).click()
  }
  await doTopo('Perfil')
  await expect(
    page
      .getByRole('region', { name: 'O que você ouviu' })
      .getByRole('link', { name: 'OK Computer' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Diário', exact: true }).click()

  await doTopo('Configurações')
  await page.getByRole('tab', { name: 'Backup' }).click()
  const baixado = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar backup' }).click()
  const backup = await (await baixado).path()

  await page.getByRole('link', { name: 'Diário' }).click()
  await editar.click()
  await page.getByRole('button', { name: /Excluir/ }).click()
  await expect(editar).toHaveCount(0)

  await doTopo('Configurações')
  await page.getByRole('tab', { name: 'Backup' }).click()
  await page.getByLabel('Arquivo de backup').setInputFiles(backup)
  await page.getByRole('button', { name: 'Substituir tudo' }).click()
  await expect(page.getByText(/^Backup importado: 1 escuta/)).toBeVisible()
  await page.getByRole('link', { name: 'Diário' }).click()
  await expect(editar).toHaveCount(1)
  expect(semResposta).toEqual([])
})
