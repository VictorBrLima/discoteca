import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { carregarEnquadramentos } from '../src/componentes/enquadramento'
import { servidor } from './msw/servidor'

// O primeiro teste de cada arquivo carrega o app frio no jsdom; com a suíte
// em paralelo, isso passa do 1 s padrão das esperas (findBy, waitFor). As
// esperas acabam assim que a tela responde: o limite maior não atrasa nada.
configure({ asyncUtilTimeout: 3000 })

// O jsdom não implementa o <dialog> modal: aqui showModal e close só mudam o
// atributo open e avisam o fechamento. Foco preso, Esc e fundo escurecido são
// do navegador e ficam para as capturas e o Playwright. Os testes que rodam no
// Node, sem DOM, não têm o elemento.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function (
    this: HTMLDialogElement,
    valor?: string,
  ) {
    if (!this.open) return
    this.open = false
    if (valor !== undefined) this.returnValue = valor
    this.dispatchEvent(new Event('close'))
  }
}

// O jsdom não rola elementos: a posição da linha do tempo fica para as capturas.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollTo ??= () => {}
  Element.prototype.scrollBy ??= () => {}
  Element.prototype.scrollIntoView ??= () => {}
}

// A tabela dos rostos (decisão 0079) muda a cada rodada do script: aqui ela é
// vazia, e chega antes, para a foto aparecer já no primeiro desenho.
vi.mock('../src/dados/enquadramentos.json', () => ({ default: {} }))
beforeAll(carregarEnquadramentos)

// Testes nunca vão à rede: um pedido sem resposta gravada faz o teste falhar.
beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  servidor.resetHandlers()
  cleanup()
})
afterAll(() => servidor.close())
