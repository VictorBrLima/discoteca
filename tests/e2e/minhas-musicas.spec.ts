// O nome do artista acompanha a rolagem das favoritas (decisão 0083): só um
// navegador de verdade calcula onde ele para.
import { expect, test, type Page } from '@playwright/test'
import { trocarRede } from './rede.ts'

const ARTISTAS = ['Akon', 'Björk', 'Criolo']

const FAVORITAS = ARTISTAS.flatMap((artista) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `${artista}-${i + 1}`,
    gravacaoId: `${artista}-${i + 1}`,
    albumId: `disco-${artista}`,
    edicaoId: `edicao-${artista}`,
    criadoEm: '2026-12-28T00:00:00.000Z',
    retrato: {
      titulo: `Faixa ${i + 1}`,
      posicao: `1.${i + 1}`,
      album: {
        albumId: `disco-${artista}`,
        titulo: 'Disco',
        artista,
        artistaId: `artista-${artista}`,
        ano: 2000,
        data: '2000-01-01',
      },
    },
  })),
)

/** Doze favoritas de cada artista, direto no banco do navegador. */
async function guardarFavoritas(page: Page) {
  await page.goto('/minhas-musicas')
  await expect(page.getByText('Nenhuma favorita ainda')).toBeVisible()
  // Em texto, porque os tipos daqui são os do Node, sem os do navegador.
  await page.evaluate(`(async () => {
    const bancos = await indexedDB.databases()
    const { name } = bancos.find((b) => b.name.startsWith('discoteca'))
    await new Promise((pronto, falha) => {
      const pedido = indexedDB.open(name)
      pedido.onerror = () => falha(pedido.error)
      pedido.onsuccess = () => {
        const banco = pedido.result
        const gravacao = banco.transaction('favoritas', 'readwrite')
        for (const favorita of ${JSON.stringify(FAVORITAS)})
          gravacao.objectStore('favoritas').put(favorita)
        gravacao.onerror = () => falha(gravacao.error)
        gravacao.oncomplete = () => {
          banco.close()
          pronto()
        }
      }
    })
  })()`)
  await page.reload()
  await expect(page.getByText('36 faixas de 3 artistas')).toBeVisible()
}

const nome = (page: Page, artista: string) =>
  page.getByRole('heading', { level: 2, name: artista })
const alto = async (page: Page, artista: string) =>
  Math.round((await nome(page, artista).boundingBox())!.y)
const baseDoTopo = (page: Page) =>
  page
    .getByRole('banner')
    .evaluate((topo) => Math.round(topo.getBoundingClientRect().bottom))

/** Rola até a faixa ficar no meio da janela. */
const rolarAte = (page: Page, artista: string, faixa: number) =>
  page
    .getByRole('region', { name: artista })
    .getByRole('listitem')
    .nth(faixa - 1)
    .evaluate((linha) => linha.scrollIntoView({ block: 'center' }))

for (const largura of [1280, 900])
  test(`o nome fica embaixo do topo e dá lugar ao próximo, em ${largura}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largura, height: 700 })
    await trocarRede(page)
    await guardarFavoritas(page)
    const folga = largura > 1000 ? 16 : 0

    for (const artista of ['Akon', 'Björk']) {
      await rolarAte(page, artista, 8)
      await expect
        .poll(() => alto(page, artista))
        .toBe((await baseDoTopo(page)) + folga)
    }
    await expect(nome(page, 'Akon')).not.toBeInViewport()
  })

test('no celular, o nome sobe quando o topo some e desce quando ele volta', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await trocarRede(page)
  await guardarFavoritas(page)

  await rolarAte(page, 'Björk', 8)
  await expect.poll(() => alto(page, 'Björk')).toBe(0)

  await page.mouse.wheel(0, -60)
  await expect.poll(() => baseDoTopo(page)).toBeGreaterThan(0)
  await expect
    .poll(async () => (await alto(page, 'Björk')) - (await baseDoTopo(page)))
    .toBe(0)
})
