// Tira as imagens que o Android e o Chrome mostram ao instalar a Discoteca, e
// desenha os ícones dos atalhos (decisão 0099). Os dados são as respostas
// gravadas dos testes; as capas e as fotos vêm da internet.
//
// Uso:   node scripts/imagens-do-app.mjs
// Saída: public/instalar/*.jpg e public/atalho-*.png. Os nomes e os tamanhos
//        estão no manifesto (vite.config.ts).

import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { trocarRede } from '../tests/e2e/rede.ts'

const ARTISTA = 'artista/a74b1b7f-71a5-4011-9441-d0b5e4122711'
const ALBUM = 'album/b1392450-e666-3926-a536-22c65f834433'
const CELULAR = {
  viewport: { width: 390, height: 780 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
}
const COMPUTADOR = { viewport: { width: 1280, height: 800 } }

// Os mesmos desenhos de src/componentes/icones.tsx, dentro do círculo que o
// Android recorta.
const ATALHOS = {
  registrar:
    '<g transform="translate(22 22) scale(1.625)"><circle cx="16" cy="16" r="13.5" stroke-width="2.2"/><path d="M6.8 16a9.2 9.2 0 0 1 9.2-9.2M25.2 16a9.2 9.2 0 0 1-9.2 9.2" stroke-width="1.7"/><path d="M16 11.2v9.6M11.2 16h9.6" stroke-width="2.8"/></g>',
  buscar:
    '<g transform="translate(23 23) scale(2.08)" stroke-width="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></g>',
}

for (const nome of [
  'SUPABASE_URL',
  'SUPABASE_CHAVE',
  'VAPID_PUBLICA',
  'SPOTIFY_CLIENT_ID',
])
  process.env[`VITE_${nome}`] = ''

mkdirSync('public/instalar', { recursive: true })
const servidor = await createServer({
  logLevel: 'error',
  server: { port: 5191 },
})
let navegador
try {
  await servidor.listen()
  const base = servidor.resolvedUrls.local[0]
  navegador = await chromium.launch({ channel: 'chrome' })
  await desenharAtalhos()
  const estado = await comecarODiario(base)
  await tirar(base, estado, CELULAR, 'inicio', '')
  await tirar(base, estado, CELULAR, 'jornada', `${ARTISTA}/jornada`)
  await tirar(base, estado, CELULAR, 'album', ALBUM)
  await tirar(base, estado, CELULAR, 'busca', 'explorar')
  await tirar(base, estado, COMPUTADOR, 'computador', ALBUM)
} finally {
  await navegador?.close()
  await servidor.close()
}

async function desenharAtalhos() {
  const page = await navegador.newPage({
    viewport: { width: 96, height: 96 },
    deviceScaleFactor: 2,
  })
  for (const [nome, desenho] of Object.entries(ATALHOS)) {
    await page.setContent(
      `<body style="margin:0"><svg width="96" height="96" viewBox="0 0 96 96" style="display:block"><rect width="96" height="96" fill="#2f45b5"/><g fill="none" stroke="#f2efe8" stroke-linecap="round" stroke-linejoin="round">${desenho}</g></svg>`,
    )
    await page.screenshot({ path: `public/atalho-${nome}.png` })
  }
  await page.close()
}

async function abrir(base, opcoes, rota) {
  const contexto = await navegador.newContext({
    locale: 'pt-BR',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    ...opcoes,
  })
  // Sem o aviso de que o navegador pode apagar os registros.
  await contexto.addInitScript(() => {
    navigator.storage.persist = async () => true
    navigator.storage.persisted = async () => true
  })
  const page = await contexto.newPage()
  await trocarRede(page)
  await page.route(
    (url) => url.hostname !== 'localhost',
    (pedido) =>
      pedido.request().resourceType() === 'image'
        ? pedido.continue()
        : pedido.fallback(),
  )
  await page.goto(new URL(rota, base).href)
  return { contexto, page }
}

/** Uma jornada com dois discos ouvidos: o da vez é o OK Computer. */
async function comecarODiario(base) {
  const { contexto, page } = await abrir(base, COMPUTADOR, ARTISTA)
  await page.getByRole('button', { name: 'Começar jornada' }).click()
  await page.goto(new URL(`${ARTISTA}/jornada`, base).href)
  for (const [disco, passos] of [
    ['Pablo Honey', 7],
    ['The Bends', 9],
  ]) {
    await page
      .getByRole('region', { name: disco, exact: true })
      .getByRole('button', { name: 'Registrar escuta' })
      .click()
    const nota = page.getByRole('dialog').getByRole('slider').first()
    await nota.focus()
    for (let i = 0; i < passos; i++) await nota.press('ArrowRight')
    await page.getByRole('button', { name: 'Salvar escuta' }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  const estado = await contexto.storageState({ indexedDB: true })
  await contexto.close()
  return estado
}

async function tirar(base, estado, aparelho, nome, rota) {
  const opcoes = { ...aparelho, storageState: estado }
  const { contexto, page } = await abrir(base, opcoes, rota)
  await page.waitForLoadState('networkidle').catch(() => undefined)
  await page.waitForTimeout(5000)
  await page.screenshot({
    path: `public/instalar/${nome}.jpg`,
    type: 'jpeg',
    quality: 80,
  })
  await contexto.close()
}
