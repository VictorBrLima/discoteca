import { defineConfig } from '@playwright/test'

// Testes ponta a ponta (fase-1.md, Decisões de teste): `npm run e2e`, rodados
// localmente antes de abrir o PR e de promover qa → main. Usam o Chrome instalado e o servidor
// do `npm run dev`, que sobe se não estiver no ar: o Vite aceita um por
// projeto. O navegador do teste começa vazio, sem os dados do Dev.
const PORTA = 5173

export default defineConfig({
  testDir: 'tests/e2e',
  // A fila de 1 pedido por segundo é a do app de verdade.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORTA}/`,
    channel: 'chrome',
    locale: 'pt-BR',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite --port ${PORTA} --strictPort`,
    url: `http://localhost:${PORTA}/`,
    reuseExistingServer: true,
    // Sem a conta da Fase 8, mesmo com um .env.local: o Vite não troca o que
    // já está no ambiente do processo.
    env: {
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_CHAVE: '',
      VITE_VAPID_PUBLICA: '',
      VITE_SPOTIFY_CLIENT_ID: '',
    },
  },
})
