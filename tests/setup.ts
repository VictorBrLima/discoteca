import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { servidor } from './msw/servidor'

// O primeiro teste de cada arquivo carrega o app frio no jsdom; com a suíte
// em paralelo, isso passa do 1 s padrão das esperas (findBy, waitFor). As
// esperas acabam assim que a tela responde: o limite maior não atrasa nada.
configure({ asyncUtilTimeout: 3000 })

// Testes nunca vão à rede: um pedido sem resposta gravada faz o teste falhar.
beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  servidor.resetHandlers()
  cleanup()
})
afterAll(() => servidor.close())
