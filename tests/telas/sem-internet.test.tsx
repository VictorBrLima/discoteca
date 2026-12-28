import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarIndice } from '../../src/api/indice'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarSalvos } from '../../src/api/salvos'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import type { FontesDaBusca } from '../../src/componentes/busca/fontes'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import albumOkComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const ARQUIVO = 'indice-de-teste.json'

let cache: Cache
let banco: BancoDoUsuario
let online: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  cache = new Cache(`teste-sem-internet-${crypto.randomUUID()}`)
  banco = new BancoDoUsuario(`teste-sem-internet-${crypto.randomUUID()}`)
  online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  servidor.use(http.get(/^https:/, () => HttpResponse.error()))
})
afterEach(async () => {
  online.mockRestore()
  await cache.apagarTudo()
  await banco.delete()
})

/** Com a espera de verdade entre as tentativas: só uma cabe no teste. */
function abrir(rota: string, catalogo?: FontesDaBusca['catalogo']) {
  irPara(rota)
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0), ListenBrainz: new Fila(0) },
  })
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      busca={{
        indice: criarIndice({ cliente, cache, arquivo: ARQUIVO, base: '/' }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
        salvos: criarSalvos(cache),
        catalogo,
      }}
    />,
  )
  return userEvent.setup()
}

function voltarAConexao() {
  online.mockReturnValue(true)
  act(() => {
    window.dispatchEvent(new Event('online'))
  })
}

function cairAConexao() {
  online.mockReturnValue(false)
  act(() => {
    window.dispatchEvent(new Event('offline'))
  })
}

const NAO_SALVO = /Ele abre sozinho quando a conexão voltar/

describe('uma tela que não foi salva', () => {
  it('diz logo que não foi salva e abre sozinha quando a conexão volta', async () => {
    abrir(`/album/${OK_COMPUTER}`)
    expect(await screen.findByText(NAO_SALVO)).toBeInTheDocument()

    servidor.use(
      http.get(
        `https://musicbrainz.org/ws/2/release-group/${OK_COMPUTER}`,
        () => HttpResponse.json(albumOkComputer),
      ),
    )
    voltarAConexao()
    expect(
      await screen.findByRole('heading', { name: /OK Computer/, level: 1 }),
    ).toBeInTheDocument()
    expect(screen.queryByText(NAO_SALVO)).not.toBeInTheDocument()
  })

  it('também diz logo quando a conexão cai com o app aberto', async () => {
    online.mockReturnValue(true)
    abrir('/regras')
    await screen.findByRole('heading', { level: 1 })
    cairAConexao()
    irPara(`/album/${OK_COMPUTER}`)
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(await screen.findByText(NAO_SALVO)).toBeInTheDocument()
  })
})

describe('a busca', () => {
  const url = (id: string, tipo: string) =>
    `https://musicbrainz.org/ws/2/${tipo}/${id}?inc=x&fmt=json`

  it('diz que precisa de internet e mostra só o que está salvo', async () => {
    await cache.guardar(
      new URL(`/${ARQUIVO}`, location.href).href,
      'indice',
      indiceDeTeste,
    )
    await cache.guardar(url(RADIOHEAD, 'artist'), 'artista', {})
    const usuario = abrir('/regras')
    const campo = await screen.findByRole('combobox')

    await usuario.type(campo, 'radiohead')
    expect(
      await screen.findByRole('option', { name: /Radiohead/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/A busca completa precisa de conexão/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Buscando|demorando/)).not.toBeInTheDocument()

    // Está na lista da Discoteca, mas ninguém abriu a página neste aparelho.
    await usuario.clear(campo)
    await usuario.type(campo, 'nirvana')
    expect(
      await screen.findByText('Nada salvo neste aparelho para “nirvana”.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('option')).not.toBeInTheDocument()

    voltarAConexao()
    expect(
      (await screen.findAllByRole('option', { name: /Nirvana/ })).length,
    ).toBeGreaterThan(0)
    await waitFor(() =>
      expect(
        screen.queryByText(/A busca completa precisa de conexão/),
      ).not.toBeInTheDocument(),
    )
  })

  it('na volta, traz também o que o servidor da Discoteca tem', async () => {
    const usuario = abrir('/regras', {
      buscar: async (tipo) =>
        navigator.onLine && tipo === 'artista'
          ? [
              {
                id: '11111111-1111-4111-8111-111111111111',
                nome: 'Elza Soares',
                artista: null,
                ano: null,
                pais: 'BR',
                tipo_do_artista: 'Person',
                desambiguacao: null,
              },
            ]
          : [],
    })
    await usuario.type(await screen.findByRole('combobox'), 'elza soares')
    await screen.findByText('Nada salvo neste aparelho para “elza soares”.')
    voltarAConexao()
    expect(
      await screen.findByRole('option', { name: /Elza Soares/ }),
    ).toBeInTheDocument()
  })
})
