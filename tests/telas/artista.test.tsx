import { render, screen, waitFor, within } from '@testing-library/react'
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
import buscaArtistas from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const FOTO = 'Radiohead em 2016.jpg'
const endereco = (caminho: string) => new URL(caminho, location.href).href

let cache: Cache

beforeEach(() => {
  cache = new Cache('teste-artista')
  servidor.use(
    http.get(endereco('/indice-de-teste.json'), () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/artist', () =>
      HttpResponse.json(buscaArtistas),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group/:id', ({ params }) =>
      params.id === OK_COMPUTER
        ? HttpResponse.json(albumOkComputer)
        : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', () =>
      HttpResponse.json({ 'release-group-count': 0, 'release-groups': [] }),
    ),
    // A foto do Radiohead no Wikidata, no formato da consulta SPARQL.
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({
        results: {
          bindings: [
            {
              mbid: { value: RADIOHEAD },
              foto: {
                value: `http://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(FOTO)}`,
              },
            },
          ],
        },
      }),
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

const titulo = () =>
  screen.findByRole('heading', { level: 1, name: 'Radiohead' })
const abas = () =>
  within(
    screen.getByRole('tablist', { name: 'Seções do artista' }),
  ).getAllByRole('tab')
const aba = (nome: string) => screen.getByRole('tab', { name: nome })

describe('cabeçalho do artista (F1-6)', () => {
  it('#/artista/<mbid> mostra o nome, o país e o tipo, e o título da aba do navegador', async () => {
    abrirApp(`#/artista/${RADIOHEAD}`)

    expect(await titulo()).toBeInTheDocument()
    expect(screen.getByText('Reino Unido • Banda')).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Radiohead · Discoteca'))
  })

  it('a foto do Wikidata aparece como LP', async () => {
    abrirApp(`#/artista/${RADIOHEAD}`)

    const foto = await screen.findByRole('img', { name: 'Foto de Radiohead' })
    expect(foto).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent(FOTO)),
    )
  })

  it('chega pela busca: Enter no artista abre a página dele', async () => {
    const usuario = abrirApp('#/')
    await usuario.type(
      screen.getByRole('combobox', { name: 'Buscar artistas e álbuns' }),
      'radiohead',
    )
    await screen.findByRole('option', { name: /^Radiohead,/ })
    await usuario.keyboard('{Enter}')

    expect(await titulo()).toBeInTheDocument()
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

describe('abas do artista (decisão 0017)', () => {
  it('abre na Visão geral; a Jornada só aparece na F1-8', async () => {
    abrirApp(`#/artista/${RADIOHEAD}`)
    await titulo()

    expect(abas().map((a) => a.textContent)).toEqual([
      'Visão geral',
      'Discografia',
      'Biografia',
    ])
    expect(aba('Visão geral')).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByRole('tabpanel', { name: 'Visão geral' }),
    ).toBeInTheDocument()
  })

  it('cada aba tem endereço: #/artista/<mbid>/discografia abre a Discografia', async () => {
    abrirApp(`#/artista/${RADIOHEAD}/discografia`)
    await titulo()

    expect(aba('Discografia')).toHaveAttribute('aria-selected', 'true')
    expect(aba('Visão geral')).toHaveAttribute('aria-selected', 'false')
    expect(
      screen.getByRole('tabpanel', { name: 'Discografia' }),
    ).toBeInTheDocument()
  })

  it('#/artista/<mbid>/jornada abre na Visão geral até a F1-8', async () => {
    abrirApp(`#/artista/${RADIOHEAD}/jornada`)
    await titulo()

    expect(aba('Visão geral')).toHaveAttribute('aria-selected', 'true')
    await waitFor(() =>
      expect(window.location.hash).toBe(`#/artista/${RADIOHEAD}`),
    )
  })

  it('uma aba que não existe mostra a página não encontrada', async () => {
    abrirApp(`#/artista/${RADIOHEAD}/discos`)

    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()
  })

  it('o clique troca a aba e o endereço, e o foco fica na aba', async () => {
    const usuario = abrirApp(`#/artista/${RADIOHEAD}`)
    await titulo()

    await usuario.click(aba('Biografia'))

    expect(aba('Biografia')).toHaveAttribute('aria-selected', 'true')
    expect(window.location.hash).toBe(`#/artista/${RADIOHEAD}/biografia`)
    expect(
      screen.getByRole('tabpanel', { name: 'Biografia' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(aba('Biografia')).toHaveFocus())
  })

  it('setas, Home e End andam entre as abas; só a selecionada entra no Tab', async () => {
    const usuario = abrirApp(`#/artista/${RADIOHEAD}`)
    await titulo()
    expect(abas().map((a) => a.tabIndex)).toEqual([0, -1, -1])

    aba('Visão geral').focus()
    await usuario.keyboard('{ArrowRight}')
    expect(aba('Discografia')).toHaveFocus()
    expect(aba('Discografia')).toHaveAttribute('aria-selected', 'true')
    expect(abas().map((a) => a.tabIndex)).toEqual([-1, 0, -1])

    await usuario.keyboard('{End}')
    expect(aba('Biografia')).toHaveFocus()
    await usuario.keyboard('{ArrowRight}')
    expect(aba('Visão geral')).toHaveFocus()
    await usuario.keyboard('{ArrowLeft}')
    expect(aba('Biografia')).toHaveFocus()
    await usuario.keyboard('{Home}')
    expect(aba('Visão geral')).toHaveFocus()
    expect(window.location.hash).toBe(`#/artista/${RADIOHEAD}`)
  })
})

describe('Voltar (DESIGN.md, Navigation)', () => {
  it('quem entra direto volta ao Início', async () => {
    const usuario = abrirApp(`#/artista/${RADIOHEAD}`)
    await titulo()

    await usuario.click(
      screen.getByRole('link', { name: 'Voltar para Início' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
  })

  it('quem veio do álbum volta ao álbum, com o nome dele no botão', async () => {
    const usuario = abrirApp(`#/album/${OK_COMPUTER}`)
    await usuario.click(await screen.findByRole('link', { name: 'Radiohead' }))
    await titulo()

    const voltar = screen.getByRole('button', {
      name: 'Voltar para OK Computer',
    })
    expect(voltar).toHaveTextContent('OK Computer')
    await usuario.click(voltar)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
  })

  it('trocar de aba não entra no caminho: Voltar continua levando ao álbum', async () => {
    const usuario = abrirApp(`#/album/${OK_COMPUTER}`)
    await usuario.click(await screen.findByRole('link', { name: 'Radiohead' }))
    await titulo()

    await usuario.click(aba('Discografia'))
    await usuario.click(aba('Biografia'))
    await usuario.click(
      screen.getByRole('button', { name: 'Voltar para OK Computer' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'OK Computer' }),
    ).toBeInTheDocument()
  })
})
