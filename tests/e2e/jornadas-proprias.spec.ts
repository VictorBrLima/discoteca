// Uma jornada criada pela pessoa (decisão 0089): dos três passos ao Início, com
// a capa arrastada de verdade, que o jsdom não sabe medir.
import { expect, test, type Page } from '@playwright/test'
import { trocarRede } from './rede.ts'

const DISCOS = [
  ['b1392450-e666-3926-a536-22c65f834433', 'OK Computer', 'Radiohead', 1997],
  ['b8048f24-c026-3398-b23a-b5e50716cbc7', 'Kid A', 'Radiohead', 2000],
  ['11111111-1111-4111-8111-111111111111', 'Nó na orelha', 'Criolo', 2011],
  ['22222222-2222-4222-8222-222222222222', 'AmarElo', 'Emicida', 2019],
] as const

/** Os discos já na Biblioteca, sem abrir a página de cada um. */
async function encherABiblioteca(page: Page) {
  await page.goto('/biblioteca')
  await page.getByRole('heading', { name: 'Biblioteca' }).waitFor()
  const agora = new Date().toISOString()
  const itens = DISCOS.map(([albumId, titulo, artista, ano]) => ({
    albumId,
    situacao: 'quero-ouvir',
    retrato: { albumId, titulo, artista, artistaId: 'a', ano },
    criadoEm: agora,
    alteradoEm: agora,
  }))
  // Em texto: os tipos do navegador não existem nos testes ponta a ponta.
  await page.evaluate(`new Promise((certo, errado) => {
    const pedido = indexedDB.open('discoteca-dev')
    pedido.onerror = () => errado(pedido.error)
    pedido.onsuccess = () => {
      const gravar = pedido.result.transaction('biblioteca', 'readwrite')
      for (const item of ${JSON.stringify(itens)})
        gravar.objectStore('biblioteca').put(item)
      gravar.oncomplete = () => {
        pedido.result.close()
        certo()
      }
    }
  })`)
  await page.reload()
}

test('criar uma jornada, arrastar a ordem e ver no Início', async ({
  page,
}) => {
  await trocarRede(page)
  await encherABiblioteca(page)
  await page.getByRole('link', { name: 'Biblioteca' }).click()
  await page.getByRole('tab', { name: 'Trilhas' }).click()
  await page.getByRole('link', { name: 'Nova jornada' }).click()
  await page.getByLabel('Nome da jornada').fill('Para quem nunca ouviu')
  await page.getByRole('button', { name: 'Continuar' }).click()
  for (const [, titulo] of DISCOS)
    await page.getByRole('button', { name: `${titulo} na jornada` }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()

  const lugar = (titulo: string) => page.getByLabel(`Lugar de ${titulo}`)
  const capa = (titulo: string) =>
    page.getByRole('button', { name: `Mover ${titulo}` })
  await expect(lugar('OK Computer')).toHaveValue('1')
  // Um número digitado sem Enter vale antes do arrasto seguinte.
  await lugar('Nó na orelha').fill('2')
  await capa('AmarElo').scrollIntoViewIfNeeded()
  const de = (await capa('AmarElo').boundingBox())!
  const para = (await capa('OK Computer').boundingBox())!
  await page.mouse.move(de.x + de.width / 2, de.y + 40)
  await page.mouse.down()
  await page.mouse.move(para.x + para.width / 2, para.y + 40, { steps: 12 })
  await expect(lugar('AmarElo')).toHaveValue('1')
  await page.mouse.up()
  await expect(lugar('OK Computer')).toHaveValue('2')
  await expect(lugar('Nó na orelha')).toHaveValue('3')
  await expect(page.getByText('Ordem escolhida por você')).toBeVisible()

  await page.getByRole('button', { name: 'Guardar jornada' }).click()
  await page
    .getByRole('heading', { name: 'Para quem nunca ouviu', level: 1 })
    .waitFor()
  await page.getByRole('link', { name: 'Início', exact: true }).click()
  const inicio = page.getByRole('region', { name: 'Continue sua jornada' })
  await expect(inicio.getByRole('heading', { name: 'AmarElo' })).toBeVisible()
  await expect(inicio.getByText('2019 · Disco 1 de 4')).toBeVisible()
})
