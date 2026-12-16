import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarIndice } from '../../src/api/indice'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarRoteador } from '../../src/rotas'
import albumOkComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import buscaAlbuns from '../fixtures/musicbrainz/busca-album-ok-computer.json'
import buscaArtistas from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const endereco = (caminho: string) => new URL(caminho, location.href).href

let cache: Cache

beforeEach(() => {
  cache = new Cache('teste-artista-e-album')
  servidor.use(
    http.get(endereco('/indice-de-teste.json'), () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/artist', () =>
      HttpResponse.json(buscaArtistas),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', () =>
      HttpResponse.json(buscaAlbuns),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group/:id', ({ params }) =>
      params.id === OK_COMPUTER
        ? HttpResponse.json(albumOkComputer)
        : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    // Só o Radiohead existe; outro MBID responde 404, como o MusicBrainz.
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', ({ params }) =>
      params.mbid === RADIOHEAD
        ? HttpResponse.json(artistaRadiohead)
        : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
})

function abrirApp(hash: string) {
  window.location.hash = hash
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0) },
    esperaBaseMs: 0,
  })
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        itensDoUsuario: { artistas: [], albuns: [] },
      }}
    />,
  )
  return userEvent.setup()
}

describe('página provisória do artista (até a F1-6)', () => {
  it('#/artista/<mbid> mostra o nome, o país e o tipo', async () => {
    abrirApp(`#/artista/${RADIOHEAD}`)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Radiohead' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Reino Unido • Banda')).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Radiohead · Discoteca'))
  })

  it('chega pela busca: Enter no artista abre a página dele', async () => {
    const usuario = abrirApp('#/')
    await usuario.type(
      screen.getByRole('combobox', { name: 'Buscar artistas e álbuns' }),
      'radiohead',
    )
    await screen.findByRole('option', { name: /^Radiohead,/ })
    await usuario.keyboard('{Enter}')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Radiohead' }),
    ).toBeInTheDocument()
  })

  it('MBID que o MusicBrainz não conhece: artista não encontrado', async () => {
    abrirApp('#/artista/nao-existe')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Artista não encontrado',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar ao Início' }),
    ).toBeInTheDocument()
  })

  it('com o MusicBrainz fora, mostra o aviso com Tentar de novo', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/artist/:mbid',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )
    abrirApp(`#/artista/${RADIOHEAD}`)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'MusicBrainz não respondeu. Tente de novo em alguns minutos.',
    )
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    ).toBeInTheDocument()
  })
})

describe('página mínima do álbum (até a F1-9)', () => {
  it('#/album/<release group> mostra o nome, o ano e o atalho para o artista (14)', async () => {
    abrirApp(`#/album/${OK_COMPUTER}`)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
    expect(screen.getByText('1997')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Radiohead' })).toHaveAttribute(
      'href',
      `#/artista/${RADIOHEAD}`,
    )
    await waitFor(() => expect(document.title).toBe('OK Computer · Discoteca'))
  })

  it('o atalho leva à página do artista', async () => {
    const usuario = abrirApp(`#/album/${OK_COMPUTER}`)
    await usuario.click(await screen.findByRole('link', { name: 'Radiohead' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Radiohead' }),
    ).toBeInTheDocument()
  })

  it('chega pela busca, na aba Álbuns', async () => {
    const usuario = abrirApp('#/')
    const campo = screen.getByRole('combobox', {
      name: 'Buscar artistas e álbuns',
    })
    await usuario.click(campo)
    await usuario.click(screen.getByRole('tab', { name: 'Álbuns' }))
    await usuario.type(campo, 'ok computer')
    await usuario.click(
      await screen.findByRole('option', { name: /^OK Computer, 1997/ }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
  })

  it('álbum que o MusicBrainz não conhece: álbum não encontrado', async () => {
    abrirApp('#/album/nao-existe')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Álbum não encontrado',
      }),
    ).toBeInTheDocument()
  })

  it('com o MusicBrainz fora, mostra o aviso com Tentar de novo', async () => {
    servidor.use(
      http.get(
        'https://musicbrainz.org/ws/2/release-group/:id',
        () => new HttpResponse(null, { status: 503 }),
      ),
    )
    abrirApp(`#/album/${OK_COMPUTER}`)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'MusicBrainz não respondeu. Tente de novo em alguns minutos.',
    )
  })
})
