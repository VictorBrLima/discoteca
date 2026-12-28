// A rede dos testes ponta a ponta: as respostas gravadas no lugar das fontes.
// Um endereço sem resposta volta na lista, que cada teste confere vazia.
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'

const gravada = (arquivo: string): string =>
  readFileSync(new URL(`../fixtures/${arquivo}`, import.meta.url), 'utf8')

/** As páginas da discografia gravada, pelo offset pedido. */
const PAGINAS = new Map(
  ['', '-2'].map((n, i) => [
    String(i * 100),
    gravada(`musicbrainz/discografia-radiohead${n}.json`),
  ]),
)

/** Sem nenhum disco no MusicBrainz: os dele vêm da Apple. */
const ALBERTO_SALGADO = '68b2a83f-6a7c-4a90-bee8-028784ab59c9'

/** O corpo gravado para o endereço; undefined quando não há. */
function resposta({ hostname, pathname, searchParams }: URL) {
  // Os discos de quem não os tem no MusicBrainz (decisão 0080).
  if (hostname === 'itunes.apple.com')
    return gravada(
      pathname === '/search'
        ? 'apple/artistas-alberto-salgado.json'
        : searchParams.get('entity') === 'song'
          ? 'apple/disco-tutorial-de-ebo.json'
          : 'apple/discos-alberto-salgado.json',
    )
  if (hostname === 'query.wikidata.org')
    // A da crítica do disco também pede os prêmios (P1411): vem antes.
    return searchParams.get('query')?.includes('P444')
      ? gravada('wikidata/avaliacoes-ok-computer.json')
      : searchParams.get('query')?.includes('P1411')
        ? gravada('wikidata/premios-radiohead.json')
        : searchParams.get('query')?.includes('schema:about')
          ? gravada('wikidata/artigos-ok-computer.json')
          : '{"results":{"bindings":[]}}'
  if (hostname === 'pt.wikipedia.org')
    return gravada('wikipedia/estudo-ok-computer.json')
  // A coluna e as recomendações do Início (F1-16).
  if (hostname === 'labs.api.listenbrainz.org')
    return gravada('listenbrainz/parecidos-radiohead.json')
  if (pathname === '/1/stats/sitewide/release-groups')
    return gravada('listenbrainz/em-alta-albuns.json')
  if (pathname === '/1/stats/sitewide/artists')
    return gravada('listenbrainz/em-alta-artistas.json')
  if (hostname === 'api.listenbrainz.org') return '[]'
  if (hostname !== 'musicbrainz.org') return undefined
  switch (pathname.replace('/ws/2/', '')) {
    case 'artist':
      if (/alberto/i.test(searchParams.get('query') ?? ''))
        return `{"artists":[${gravada('musicbrainz/artista-alberto-salgado.json')}]}`
      return gravada('musicbrainz/busca-artista-radiohead.json')
    case 'recording':
      return gravada('musicbrainz/busca-musica-karma-police-recorte.json')
    case 'release-group':
      if (searchParams.has('query')) return '{"count":0,"release-groups":[]}'
      // As participações (Fase 4): só a primeira página foi gravada.
      if (searchParams.get('inc') === 'artist-credits')
        return searchParams.get('offset') === '0'
          ? gravada('musicbrainz/participacoes-radiohead.json')
          : '{"release-group-count":588,"release-groups":[]}'
      if (searchParams.get('artist') === ALBERTO_SALGADO)
        return '{"release-group-count":0,"release-groups":[]}'
      return PAGINAS.get(searchParams.get('offset') ?? '0')
    case 'release':
      // Os lançamentos de cada país (Fase 6) buscam por texto.
      if (searchParams.has('query')) return '{"count":0,"releases":[]}'
      return gravada('musicbrainz/edicoes-ok-computer.json')
    case 'artist/a74b1b7f-71a5-4011-9441-d0b5e4122711':
      return gravada('musicbrainz/artista-radiohead.json')
    case `artist/${ALBERTO_SALGADO}`:
      return gravada('musicbrainz/artista-alberto-salgado.json')
    case 'artist/8ed2e0b3-aa4c-4e13-bec3-dc7393ed4d6b':
      return gravada('musicbrainz/artista-thom-yorke.json')
    case 'release-group/b1392450-e666-3926-a536-22c65f834433':
      return searchParams.get('inc') === 'ratings'
        ? gravada('musicbrainz/nota-do-publico-ok-computer.json')
        : gravada('musicbrainz/album-ok-computer.json')
    // As faixas da original e da edição especial digital de 2017.
    case 'release/1834eae1-741b-3c03-9ca5-0df3decb43ea':
      return gravada('musicbrainz/faixas-ok-computer.json')
    case 'release/d7881c68-914a-4da3-8a7d-be89f0201307':
      return gravada('musicbrainz/faixas-ok-computer-oknotok.json')
    default:
      return undefined
  }
}

/** Troca a rede externa; devolve os endereços que ficaram sem resposta. */
export async function trocarRede(page: Page): Promise<string[]> {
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
