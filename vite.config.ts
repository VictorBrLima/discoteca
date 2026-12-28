import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { PAGINAS_DA_PREVIA, paginasDaPrevia } from './scripts/previa/plugin.ts'
import { ambienteDoModo } from './src/ambiente.ts'

// O modo do Vite escolhe o ambiente (Dev, QA ou PRD); ver src/ambiente.ts.
// O Vitest roda no modo "test", que não é um ambiente publicado.
// Na Fase 7, o vite-plugin-pwa gera o manifesto e o service worker
// (src/sw.ts, decisão 0036); no desenvolvimento e nos testes ele fica de fora.
// Na Fase 8, a conta é obrigatória (decisão 0037): QA e PRD não saem sem o
// endereço e a chave pública do Supabase, que vêm das variáveis do
// repositório no GitHub (ou do .env.local, na build feita aqui).
function exigirConta(mode: string) {
  if (mode !== 'qa' && mode !== 'production') return
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const faltam = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_CHAVE'].filter(
    (nome) => !env[nome],
  )
  if (faltam.length > 0)
    throw new Error(
      `Falta ${faltam.join(' e ')}: sem eles, o ${mode} sairia sem login (docs/conta-no-supabase.md).`,
    )
}

const iconeDoAtalho = (nome: string) => ({
  src: `atalho-${nome}.png`,
  sizes: '192x192',
  type: 'image/png',
})

function imagemDaInstalacao(nome: string, label: string) {
  const larga = nome === 'computador'
  return {
    src: `instalar/${nome}.jpg`,
    sizes: larga ? '1280x800' : '780x1560',
    type: 'image/jpeg',
    form_factor: larga ? ('wide' as const) : ('narrow' as const),
    label,
  }
}

export default defineConfig(({ mode }) => {
  exigirConta(mode)
  return {
    base: mode === 'test' ? '/' : ambienteDoModo(mode).base,
    // Nos testes, o registro do service worker é um dublê que não faz nada.
    resolve:
      mode === 'test'
        ? {
            alias: {
              'virtual:pwa-register': fileURLToPath(
                new URL('./tests/stubs/pwa-register.ts', import.meta.url),
              ),
            },
          }
        : undefined,
    plugins: [
      react(),
      tailwindcss(),
      mode !== 'test' &&
        VitePWA({
          strategies: 'injectManifest',
          srcDir: 'src',
          filename: 'sw.ts',
          registerType: 'prompt',
          // O registro fica com src/pwa/registrar.ts.
          injectRegister: false,
          manifest: {
            name: ambienteDoModo(mode).faixaQA ? 'Discoteca QA' : 'Discoteca',
            short_name: ambienteDoModo(mode).faixaQA
              ? 'Discoteca QA'
              : 'Discoteca',
            description:
              'Diário de escuta guiado: a obra de um artista na ordem de lançamento, disco a disco.',
            lang: 'pt-BR',
            start_url: '.',
            scope: '.',
            display: 'standalone',
            background_color: '#16130f',
            theme_color: '#16130f',
            icons: [
              { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
              {
                src: 'pwa-maskable-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
              },
            ],
            // Quem segura o ícone do app (decisão 0099); src/componentes/
            // useAtalhoDoIcone.ts lê o endereço.
            shortcuts: [
              {
                name: 'Registrar escuta',
                short_name: 'Registrar',
                url: './?atalho=registrar',
                icons: [iconeDoAtalho('registrar')],
              },
              {
                name: 'Buscar',
                url: './explorar?atalho=buscar',
                icons: [iconeDoAtalho('buscar')],
              },
            ],
            // O que o Android e o Chrome mostram ao instalar; tiradas por
            // scripts/imagens-do-app.mjs.
            screenshots: [
              imagemDaInstalacao('inicio', 'O próximo disco da sua jornada'),
              imagemDaInstalacao('jornada', 'Os discos na ordem em que saíram'),
              imagemDaInstalacao('album', 'Sua nota, sua resenha e as faixas'),
              imagemDaInstalacao('busca', 'Artistas, álbuns e músicas'),
              imagemDaInstalacao('computador', 'A Discoteca no computador'),
            ],
          },
          injectManifest: {
            // O app, os ícones e as fontes dos alfabetos latinos. O índice da
            // busca e os dados das fontes ficam no cache do cliente.
            globPatterns: [
              '**/*.{js,css,html,svg}',
              'pwa-*.png',
              'apple-touch-icon.png',
              '**/*latin*.woff2',
            ],
            globIgnores: PAGINAS_DA_PREVIA,
          },
        }),
      // Depois do PWA, que guarda só o index.html (decisão 0061).
      mode !== 'test' && paginasDaPrevia(ambienteDoModo(mode)),
    ],
    test: {
      environment: 'jsdom',
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
    },
  }
})
