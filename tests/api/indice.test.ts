import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Cache } from '../../src/api/cache'
import { criarCliente, type Cliente } from '../../src/api/cliente'
import { criarIndice } from '../../src/api/indice'
import exemplo from '../fixtures/exemplo-indice-busca.json'
import { servidor } from '../msw/servidor'

const ATUAL = 'indice-busca-2026-12-08.json'
const ANTERIOR = 'indice-busca-2026-11-01.json'

/** O endereço que o navegador monta a partir da base do ambiente. */
const endereco = (caminho: string) => new URL(caminho, location.href).href

let cache: Cache
let cliente: Cliente

beforeEach(() => {
  cache = new Cache('teste-indice')
  // Espera base 0: as novas tentativas acontecem sem esperar de verdade.
  cliente = criarCliente({ cache, filas: {}, esperaBaseMs: 0 })
})
afterEach(async () => {
  await cache.apagarTudo()
})

/** Um app que abre com este arquivo e esta base. */
const abrir = (arquivo: string | null, base = '/') =>
  criarIndice({ cliente, cache, arquivo, base })

/** Serve o arquivo em `caminho` e conta os pedidos. */
function servir(caminho: string, resposta: () => Response) {
  const pedidos: string[] = []
  servidor.use(
    http.get(endereco(caminho), ({ request }) => {
      pedidos.push(request.url)
      return resposta()
    }),
  )
  return pedidos
}

const indiceDe = (versao: string) => ({ ...exemplo, versao })

describe('índice de busca', () => {
  it('a primeira busca baixa o arquivo a partir da base do site', async () => {
    const pedidos = servir(`/${ATUAL}`, () => HttpResponse.json(exemplo))
    const indice = await abrir(ATUAL).obter()
    expect(pedidos).toHaveLength(1)
    expect(indice?.artistas.map((a) => a.nome)).toEqual([
      'Radiohead',
      'Beyoncé',
    ])
    expect(indice?.albuns.map((a) => a.nome)).toEqual(['OK Computer'])
  })

  it('no QA, baixa de /discoteca/qa/', async () => {
    const pedidos = servir(`/discoteca/qa/${ATUAL}`, () =>
      HttpResponse.json(exemplo),
    )
    await abrir(ATUAL, '/discoteca/qa/').obter()
    expect(pedidos).toEqual([endereco(`/discoteca/qa/${ATUAL}`)])
  })

  it('ao abrir o app de novo, usa a cópia guardada sem ir à rede', async () => {
    const pedidos = servir(`/${ATUAL}`, () => HttpResponse.json(exemplo))
    await abrir(ATUAL).obter()
    const indice = await abrir(ATUAL).obter()
    expect(pedidos).toHaveLength(1)
    expect(indice?.versao).toBe('2026-12-08')
  })

  it('com data nova no nome, baixa a versão nova e apaga a antiga do cache', async () => {
    servir(`/${ANTERIOR}`, () => HttpResponse.json(indiceDe('2026-11-01')))
    await abrir(ANTERIOR).obter()
    servir(`/${ATUAL}`, () => HttpResponse.json(indiceDe('2026-12-08')))
    const indice = await abrir(ATUAL).obter()
    expect(indice?.versao).toBe('2026-12-08')
    expect(await cache.ler(endereco(`/${ANTERIOR}`))).toBeUndefined()
  })

  it('sem rede e sem cópia guardada, segue sem índice e sem erro', async () => {
    servir(`/${ATUAL}`, () => HttpResponse.error())
    expect(await abrir(ATUAL).obter()).toBeNull()
  })

  it('sem rede, usa a cópia de uma versão anterior', async () => {
    servir(`/${ANTERIOR}`, () => HttpResponse.json(indiceDe('2026-11-01')))
    await abrir(ANTERIOR).obter()
    servir(`/${ATUAL}`, () => HttpResponse.error())
    expect((await abrir(ATUAL).obter())?.versao).toBe('2026-11-01')
  })

  it('arquivo fora do ar ou que não é JSON também segue sem índice', async () => {
    servir(`/${ATUAL}`, () => new HttpResponse(null, { status: 404 }))
    expect(await abrir(ATUAL).obter()).toBeNull()
    servir(
      `/${ATUAL}`,
      () =>
        new HttpResponse('<!DOCTYPE html>', {
          headers: { 'Content-Type': 'text/html' },
        }),
    )
    expect(await abrir(ATUAL).obter()).toBeNull()
  })

  it('antes da primeira geração do índice, segue sem índice e sem ir à rede', async () => {
    expect(await abrir(null).obter()).toBeNull()
  })

  it('duas buscas ao mesmo tempo fazem um download só', async () => {
    const pedidos = servir(`/${ATUAL}`, () => HttpResponse.json(exemplo))
    const indice = abrir(ATUAL)
    await Promise.all([indice.obter(), indice.obter()])
    expect(pedidos).toHaveLength(1)
  })

  it('depois de uma falha, a próxima busca tenta baixar de novo', async () => {
    let semRede = true
    const pedidos = servir(`/${ATUAL}`, () =>
      semRede ? HttpResponse.error() : HttpResponse.json(exemplo),
    )
    const indice = abrir(ATUAL)
    expect(await indice.obter()).toBeNull()
    semRede = false
    expect((await indice.obter())?.versao).toBe('2026-12-08')
    // 4 tentativas na primeira busca (cliente.obter) e 1 na segunda.
    expect(pedidos).toHaveLength(5)
  })
})
