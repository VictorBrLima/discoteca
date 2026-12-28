import { render, screen, within } from '@testing-library/react'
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
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { EXPLORAR } from '../../src/dados/explorar'
import type { DiscoDoExplorar } from '../../src/dominio/explorar'
import { hojeLocal } from '../../src/dominio/registro'
import indiceTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'

const disco = (
  id: string,
  data: string,
  generos: string[] = ['rock'],
): DiscoDoExplorar => ({
  id,
  titulo: `Disco ${id}`,
  artista: 'Alguém',
  artistaId: 'a',
  data,
  generos,
})
const HOJE = hojeLocal(new Date())

/** O que cada arquivo de public/paginas responde; o resto é 404. */
let paginas: Record<string, DiscoDoExplorar[]>

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  cache = new Cache('teste-explorar')
  banco = new BancoDoUsuario(`teste-explorar-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  paginas = {}
  servidor.use(
    http.get(new URL('/paginas/:arquivo', location.href).href, ({ params }) => {
      const pagina = paginas[String(params.arquivo).replace('.json', '')]
      return pagina
        ? HttpResponse.json(pagina)
        : new HttpResponse(null, { status: 404 })
    }),
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/release', () =>
      HttpResponse.json({ 'release-count': 0, releases: [] }),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    http.get('https://api.listenbrainz.org/*', () => HttpResponse.json([])),
    http.get('https://labs.api.listenbrainz.org/*', () =>
      HttpResponse.json([]),
    ),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(hash: string) {
  irPara(hash)
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0) },
    esperaBaseMs: 0,
  })
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
    />,
  )
  return userEvent.setup()
}

describe('Explorar (decisão 0067)', () => {
  it('mostra os gêneros mais ouvidos, todos com um toque, e as décadas', async () => {
    const usuario = abrir('/explorar')
    const generos = within(
      await screen.findByRole('region', { name: 'Gêneros' }),
    )
    expect(generos.getAllByRole('link')).toHaveLength(24)
    await usuario.click(
      generos.getByRole('button', {
        name: `Ver os ${EXPLORAR.generos.length} gêneros`,
      }),
    )
    expect(generos.getAllByRole('link')).toHaveLength(EXPLORAR.generos.length)
    expect(
      within(screen.getByRole('region', { name: 'Décadas' })).getByRole(
        'link',
        { name: 'Anos 70' },
      ),
    ).toHaveAttribute('href', '/decada/1970')
  })

  it('as trilhas vêm antes dos gêneros (decisão 0074)', async () => {
    abrir('/explorar')
    const trilhas = await screen.findByRole('region', {
      name: 'Trilhas de gênero',
    })
    const generos = screen.getByRole('region', { name: 'Gêneros' })
    expect(
      trilhas.compareDocumentPosition(generos) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('neste dia traz os discos da data, com há quantos anos', async () => {
    const ano = Number(HOJE.slice(0, 4))
    paginas[`dia-${HOJE.slice(5, 7)}`] = [
      disco('de hoje', `${ano - 40}${HOJE.slice(4)}`),
      disco('de outro dia', `${ano - 40}${HOJE.slice(4, 8)}00`),
    ]
    abrir('/explorar')
    const secao = within(
      await screen.findByRole('region', { name: 'Neste dia' }),
    )
    expect(await secao.findAllByRole('link')).toHaveLength(1)
    expect(secao.getByText(`${ano - 40} · há 40 anos`)).toBeInTheDocument()
  })

  it('neste dia some quando o arquivo não responde', async () => {
    abrir('/explorar')
    await screen.findByRole('region', { name: 'Gêneros' })
    await vi.waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Neste dia' }),
      ).not.toBeInTheDocument(),
    )
  })
})

describe('página do gênero', () => {
  it('os discos por década, com o que a pessoa já registrou', async () => {
    paginas['genero-rock'] = [
      disco('1', '1969-09-26', ['rock', 'pop']),
      disco('2', '1973-03-01', ['rock', 'pop']),
      disco('3', '1975', ['rock', 'pop']),
    ]
    await registro.registrarEscuta(
      {
        albumId: '2',
        titulo: 'Disco 2',
        artista: 'Alguém',
        artistaId: 'a',
        ano: 1973,
      },
      { data: '2026-12-01', nota: 4 },
    )
    abrir('/genero/rock')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rock' }),
    ).toBeInTheDocument()
    const setenta = within(
      await screen.findByRole('region', { name: 'Anos 70' }),
    )
    expect(
      setenta.getAllByRole('link').map((l) => l.getAttribute('href')),
    ).toEqual(['/album/2', '/album/3'])
    expect(await setenta.findByText('Ouvido')).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('region', { name: 'Gêneros próximos' }),
      ).getByRole('link', { name: 'pop' }),
    ).toHaveAttribute('href', '/genero/pop')
  })

  it('a linha das décadas leva ao trecho, com o foco no título', async () => {
    paginas['genero-rock'] = [
      disco('1', '1969-09-26'),
      disco('2', '1973-03-01'),
      disco('3', '1975'),
    ]
    const usuario = abrir('/genero/rock')
    const linha = within(
      await screen.findByRole('navigation', { name: 'Décadas do gênero' }),
    )
    expect(linha.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Anos 601 disco',
      'Anos 702 discos',
    ])
    await usuario.click(linha.getByRole('button', { name: /^Anos 70/ }))
    expect(screen.getByRole('heading', { name: 'Anos 70' })).toHaveFocus()
  })

  it('sem resposta, avisa e tenta de novo', async () => {
    const usuario = abrir('/genero/rock')
    const tentar = await screen.findByRole('button', { name: /tentar/i })
    paginas['genero-rock'] = [disco('1', '1969')]
    await usuario.click(tentar)
    expect(
      await screen.findByRole('region', { name: 'Anos 60' }),
    ).toBeInTheDocument()
  })

  it('gênero que não existe diz isso', async () => {
    abrir('/genero/nao-existe')
    expect(
      await screen.findByRole('heading', { name: 'Gênero não encontrado' }),
    ).toBeInTheDocument()
  })
})

describe('página da década', () => {
  it('os discos por ano, com filtro de gênero e as décadas vizinhas', async () => {
    paginas['decada-1970'] = [
      disco('1', '1970', ['rock']),
      disco('2', '1971', ['rock']),
      disco('3', '1971', ['rock']),
      disco('4', '1979', ['soul']),
      disco('5', '1979', ['soul']),
      disco('6', '1979', ['soul']),
    ]
    const usuario = abrir('/decada/1970')
    await screen.findByRole('region', { name: '1970' })
    const anos = within(
      screen.getByRole('navigation', { name: 'Anos da década' }),
    )
    expect(anos.getAllByRole('button').map((b) => b.textContent)).toEqual([
      '19701 disco',
      '19712 discos',
      '19793 discos',
    ])
    await usuario.click(anos.getByRole('button', { name: /^1979/ }))
    expect(screen.getByRole('heading', { name: '1979' })).toHaveFocus()

    await usuario.click(screen.getByRole('button', { name: 'Soul, 3' }))
    // Um ano só: não há para onde pular.
    expect(
      screen.queryByRole('navigation', { name: 'Anos da década' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: '1970' }),
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: '1979' })).getAllByRole('link'),
    ).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Anos 80' })).toHaveAttribute(
      'href',
      '/decada/1980',
    )
  })
})
