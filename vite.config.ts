import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { ambienteDoModo } from './src/ambiente.ts'

// O modo do Vite escolhe o ambiente (Dev, QA ou PRD); ver src/ambiente.ts.
// O Vitest roda no modo "test", que não é um ambiente publicado.
// O vite-plugin-pwa fica desligado até a Fase 7.
export default defineConfig(({ mode }) => ({
  base: mode === 'test' ? '/' : ambienteDoModo(mode).base,
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
}))
