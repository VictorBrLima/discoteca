// Tira capturas do app com as respostas gravadas dos testes ponta a ponta
// (tests/e2e/rede.ts), sem rede e sem conta. Sobe e derruba o próprio Vite.
//
// Uso:   npm run capturar -- /album/<id> /artista/<id>/jornada
// Opções:
//   --larguras 390,1280      as larguras das capturas (o padrão)
//   --temas escuro           escuro, claro ou os dois: claro,escuro
//   --inteira                a página inteira, e não só a primeira tela
//   --visitante              como quem não tem conta (o Início é outro)
//   --movimento              sem pedir menos movimento
//   --clicar "Críticas"      toca antes no botão, aba ou link com esse nome
//   --pasta scripts/saida/capturas
// Saída: uma linha por captura, com o arquivo e o que passou da largura.
//
// Só Radiohead e OK Computer têm respostas gravadas:
//   /artista/a74b1b7f-71a5-4011-9441-d0b5e4122711
//   /album/b1392450-e666-3926-a536-22c65f834433
// e o Alberto Salgado e o Tutorial de Ebó, da Apple (sem as capas):
//   /artista/68b2a83f-6a7c-4a90-bee8-028784ab59c9
//   /album/a991e000-0001-4000-8000-001760245004

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { trocarRede } from '../tests/e2e/rede.ts'

const { values: opcoes, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    larguras: { type: 'string', default: '390,1280' },
    temas: { type: 'string', default: 'escuro' },
    inteira: { type: 'boolean', default: false },
    visitante: { type: 'boolean', default: false },
    movimento: { type: 'boolean', default: false },
    clicar: { type: 'string' },
    pasta: { type: 'string', default: 'scripts/saida/capturas' },
  },
})
const enderecos = positionals.length > 0 ? positionals : ['/']
const larguras = opcoes.larguras.split(',').map(Number)
const temas = opcoes.temas.split(',')
if (
  larguras.some((l) => !(l > 0)) ||
  temas.some((t) => !/^(claro|escuro)$/.test(t))
) {
  console.error(
    'Larguras em números e temas claro ou escuro, com vírgula entre eles.',
  )
  process.exit(1)
}

// Sem a conta, mesmo com um .env.local, como no playwright.config.ts.
for (const nome of [
  'SUPABASE_URL',
  'SUPABASE_CHAVE',
  'VAPID_PUBLICA',
  'SPOTIFY_CLIENT_ID',
])
  process.env[`VITE_${nome}`] = ''
// Um servidor que não existe basta: sem sessão guardada, ninguém está dentro.
if (opcoes.visitante) {
  process.env.VITE_SUPABASE_URL = 'http://localhost:9'
  process.env.VITE_SUPABASE_CHAVE = 'captura'
}

mkdirSync(opcoes.pasta, { recursive: true })
const servidor = await createServer({
  logLevel: 'error',
  server: { port: 5190 },
})
let navegador
try {
  await servidor.listen()
  const base = servidor.resolvedUrls.local[0]
  navegador = await chromium.launch({ channel: 'chrome' })
  for (const endereco of enderecos)
    for (const tema of temas)
      for (const largura of larguras)
        await capturar(base, endereco, tema, largura)
} finally {
  await navegador?.close()
  await servidor.close()
}

async function capturar(base, endereco, tema, largura) {
  const contexto = await navegador.newContext({
    viewport: { width: largura, height: largura < 700 ? 844 : 900 },
    colorScheme: tema === 'claro' ? 'light' : 'dark',
    locale: 'pt-BR',
    reducedMotion: opcoes.movimento ? 'no-preference' : 'reduce',
  })
  try {
    const page = await contexto.newPage()
    const semResposta = await trocarRede(page)
    await page.goto(new URL(endereco.replace(/^\//, ''), base).href)
    // A fila do app é de 1 pedido por segundo: a rede para entre um e outro.
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2500)
    if (opcoes.clicar) {
      const nome = { name: opcoes.clicar }
      await page
        .getByRole('tab', nome)
        .or(page.getByRole('button', nome))
        .or(page.getByRole('link', nome))
        .first()
        .click()
      await page.waitForTimeout(800)
    }
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    const nome = endereco.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
    const arquivo = join(
      opcoes.pasta,
      `${nome || 'inicio'}-${tema}-${largura}.png`,
    )
    await page.screenshot({ path: arquivo, fullPage: opcoes.inteira })
    const avisos = [
      sobra > 0 ? `PASSA ${sobra}px da largura` : 'cabe na largura',
      ...(semResposta.length > 0
        ? [`${semResposta.length} pedidos sem resposta gravada`]
        : []),
    ]
    console.log(`${arquivo}: ${avisos.join('; ')}`)
  } finally {
    await contexto.close()
  }
}
