import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ambienteDoModo } from '../../src/ambiente'
import { ContextoAmbiente } from '../../src/contextoAmbiente'
import { NaoAbriu } from '../../src/telas/NaoAbriu'

const recarregar = vi.fn()

beforeEach(() => {
  sessionStorage.clear()
  recarregar.mockClear()
  vi.stubGlobal('location', { ...window.location, reload: recarregar })
  // O roteador avisa no console a falha que o teste provoca.
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function abrirComFalha(mensagem: string) {
  const roteador = createMemoryRouter([
    {
      path: '/',
      ErrorBoundary: NaoAbriu,
      HydrateFallback: () => null,
      lazy: () => Promise.reject(new TypeError(mensagem)),
    },
  ])
  return render(
    <ContextoAmbiente value={ambienteDoModo('production')}>
      <RouterProvider router={roteador} />
    </ContextoAmbiente>,
  )
}

it('sem o arquivo da tela, recarrega uma vez, e depois só oferece tentar de novo', async () => {
  const falha = 'Failed to fetch dynamically imported module: /assets/x.js'
  const { unmount } = abrirComFalha(falha)
  await screen.findByRole('heading', { name: 'Esta tela não abriu' })
  // O recarregamento vem num efeito, que pode rodar depois de o título aparecer.
  await waitFor(() => expect(recarregar).toHaveBeenCalledTimes(1))
  unmount()

  abrirComFalha(falha)
  await screen.findByRole('button', { name: 'Tentar de novo' })
  expect(recarregar).toHaveBeenCalledTimes(1)
})

it('outra falha não recarrega sozinha', async () => {
  abrirComFalha('x is undefined')
  await screen.findByRole('heading', { name: 'Esta tela não abriu' })
  expect(recarregar).not.toHaveBeenCalled()
})
