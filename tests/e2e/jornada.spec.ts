// O fluxo completo da Fase 1, do campo de busca ao Início. Só a rede é
// trocada, pelas respostas gravadas; um endereço sem resposta faz falhar.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const gravada = (arquivo: string): string =>
  readFileSync(new URL(`../fixtures/${arquivo}`, import.meta.url), 'utf8')

/** As páginas da discografia gravada, pelo offset pedido. */
const PAGINAS = new Map(
  ['', '-2', '-3', '-4', '-5', '-6'].map((n, i) => [
    String(i * 100),
    gravada(`musicbrainz/discografia-radiohead${n}.json`),
  ]),
)

/** O corpo gravado para o endereço; undefined quando não há. */
function resposta({ hostname, pathname, searchParams }: URL) {
  if (hostname === 'query.wikidata.org') return '{"results":{"bindings":[]}}'
  if (hostname === 'api.listenbrainz.org')
    return pathname.includes('top-release-groups')
      ? gravada('listenbrainz/albuns-populares-radiohead-30-primeiros.json')
      : '[]'
  if (hostname !== 'musicbrainz.org') return undefined
  switch (pathname.replace('/ws/2/', '')) {
    case 'artist':
      return gravada('musicbrainz/busca-artista-radiohead.json')
    case 'release-group':
      return searchParams.has('query')
        ? '{"count":0,"release-groups":[]}'
        : PAGINAS.get(searchParams.get('offset') ?? '0')
    case 'release':
      return gravada('musicbrainz/edicoes-ok-computer.json')
    case 'artist/a74b1b7f-71a5-4011-9441-d0b5e4122711':
      return gravada('musicbrainz/artista-radiohead.json')
    default:
      return undefined
  }
}

/** Troca a rede externa; devolve os endereços que ficaram sem resposta. */
async function trocarRede(page: Page): Promise<string[]> {
  const semResposta: string[] = []
  await page.route(
    (url) => url.hostname !== 'localhost',
    async (rota) => {
      const url = new URL(rota.request().url())
      // Sem as imagens, as capas mostram as iniciais.
      if (rota.request().resourceType() === 'image') return rota.abort()
      const body = resposta(url)
      if (body === undefined) {
        semResposta.push(url.href)
        return rota.abort()
      }
      return rota.fulfill({
        body,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
      })
    },
  )
  return semResposta
}

test('da busca ao próximo disco, e de volta pelo Início', async ({ page }) => {
  const semResposta = await trocarRede(page)
  await page.goto('/')

  await page
    .getByRole('combobox', { name: 'Buscar artistas e álbuns' })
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
  await expect(inicio.getByRole('link', { name: 'The Bends' })).toBeVisible()
  await expect(
    inicio.getByRole('link', { name: /^Ouvir no Spotify/ }),
  ).toHaveAttribute('href', /^https:\/\/open\.spotify\.com\/album\//)

  // O registro fica no navegador: recarregar não perde nada.
  await page.reload()
  await expect(inicio.getByText('1994 · Disco 2 de 9')).toBeVisible()
  expect(semResposta).toEqual([])
})
