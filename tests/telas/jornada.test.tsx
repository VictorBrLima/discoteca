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
import { criarWikipedia } from '../../src/api/wikipedia'
import { BancoDoUsuario, type ModoDaJornada } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { criarRoteador } from '../../src/rotas'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import {
  gruposDaRadiohead,
  paginasDaRadiohead,
} from '../fixtures/musicbrainz/discografia-radiohead-completa'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import edicoesSurferRosa from '../fixtures/musicbrainz/edicoes-surfer-rosa.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const PABLO_HONEY = 'cd76f76b-ff15-3784-a71d-4da3078a6851'
const THE_BENDS = 'b8048f24-c026-3398-b23a-b5e50716cbc7'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const DISCOS = discosDaDiscografia(gruposDaRadiohead)
const DE_ESTUDIO = DISCOS.filter((d) => d.tipo === 'estudio')

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

/** As edições de cada disco; sem entrada, o MusicBrainz não tem nenhuma. */
function responderEdicoes(porDisco: Record<string, object>) {
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/release', ({ request }) => {
      const id = new URL(request.url).searchParams.get('release-group') ?? ''
      return HttpResponse.json(
        porDisco[id] ?? { 'release-count': 0, releases: [] },
      )
    }),
  )
}

beforeEach(() => {
  cache = new Cache('teste-jornada-tela')
  banco = new BancoDoUsuario('teste-jornada-tela-usuario')
  registro = criarRegistro(banco, { persistir: undefined })
  responderEdicoes({ [OK_COMPUTER]: edicoesOkComputer })
  servidor.use(
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', () =>
      HttpResponse.json(artistaRadiohead),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
      const offset = Number(new URL(request.url).searchParams.get('offset'))
      return HttpResponse.json(
        paginasDaRadiohead.find((p) => p['release-group-offset'] === offset),
      )
    }),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(aba = '') {
  window.location.hash = `#/artista/${RADIOHEAD}${aba}`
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
      }}
    />,
  )
  return userEvent.setup()
}

const comecar = (modo: ModoDaJornada = 'essencial') =>
  registro.comecarJornada({
    artistaId: RADIOHEAD,
    nome: 'Radiohead',
    modo,
    discos: DISCOS,
  })
const ouvir = async (...ids: string[]) => {
  for (const albumId of ids)
    await registro.registrarEscuta(
      {
        albumId,
        titulo: DISCOS.find((d) => d.id === albumId)!.titulo,
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: null,
      },
      { data: '2026-12-01' },
    )
}

/** A coluna Sua jornada do cabeçalho. */
const coluna = () => screen.findByRole('complementary', { name: 'Sua jornada' })
const painel = (nome: string) => screen.findByRole('tabpanel', { name: nome })
const titulo = (nome: string) =>
  screen.findByRole('heading', { level: 2, name: nome })

describe('começar a jornada (histórias 18 e 26)', () => {
  it('sem jornada, a Visão geral oferece os três modos com o total de cada um', async () => {
    abrir()
    const modos = await screen.findAllByRole('radio')
    expect(modos).toHaveLength(3)
    expect(
      screen.getByRole('radio', { name: /^Essencial.*9 discos/ }),
    ).toBeChecked()
    expect(screen.getByRole('radio', { name: /^Completo/ })).not.toBeChecked()
    expect(
      screen.queryByRole('complementary', { name: 'Sua jornada' }),
    ).not.toBeInTheDocument()
  })

  it('Começar jornada mostra o disco da vez e o progresso no cabeçalho, e leva o foco a ele', async () => {
    const usuario = abrir()
    await usuario.click(
      await screen.findByRole('button', { name: 'Começar jornada' }),
    )

    expect(await coluna()).toHaveTextContent('Disco 1 de 9 · 0 ouvidos')
    const visaoGeral = within(await painel('Visão geral'))
    expect(
      visaoGeral.getByText('Pablo Honey', { selector: 'h2' }),
    ).toHaveFocus()
    expect(
      visaoGeral.queryByRole('button', { name: 'Começar jornada' }),
    ).not.toBeInTheDocument()
  })

  it('começa no modo escolhido', async () => {
    const usuario = abrir()
    await usuario.click(await screen.findByRole('radio', { name: /^Completo/ }))
    await usuario.click(screen.getByRole('button', { name: 'Começar jornada' }))
    await coluna()
    expect((await banco.jornadas.get(RADIOHEAD))?.modo).toBe('completo')
  })

  it('a aba Jornada, sem jornada, também oferece começar', async () => {
    abrir('/jornada')
    expect(
      await within(await painel('Jornada')).findByRole('heading', {
        level: 2,
        name: 'Comece a jornada',
      }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Começar jornada' }),
    ).toBeInTheDocument()
  })
})

describe('com jornada (histórias 19 e 28)', () => {
  it('a página abre na Visão geral, com o disco da vez e o atalho para a aba', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    const usuario = abrir()
    const visaoGeral = within(await painel('Visão geral'))
    expect(
      await visaoGeral.findByRole('heading', { level: 2, name: 'The Bends' }),
    ).toBeInTheDocument()

    await usuario.click(
      visaoGeral.getByRole('link', { name: 'Ir para a jornada' }),
    )
    expect(await painel('Jornada')).toBeInTheDocument()
    expect(window.location.hash).toBe(`#/artista/${RADIOHEAD}/jornada`)
  })

  it('o progresso fica no cabeçalho em todas as abas, com os sulcos descritos', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    abrir('/discografia')
    const dentro = within(await coluna())
    expect(dentro.getByText('Disco 2 de 9 · 1 ouvido')).toBeInTheDocument()
    expect(
      dentro.getByRole('img', { name: 'Jornada: disco 2 de 9, 1 ouvido' }),
    ).toBeInTheDocument()
    expect(dentro.getByRole('link', { name: 'The Bends' })).toHaveAttribute(
      'href',
      `#/album/${THE_BENDS}`,
    )
  })
})

describe('marcar como ouvido (história 29)', () => {
  it('mostra o próximo disco, pulando o Abandonado; Desfazer volta', async () => {
    await comecar()
    await registro.definirSituacao(
      {
        albumId: THE_BENDS,
        titulo: 'The Bends',
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: 1995,
      },
      'abandonado',
    )
    const usuario = abrir('/jornada')
    await titulo('Pablo Honey')

    await usuario.click(
      screen.getByRole('button', { name: 'Marcar como ouvido' }),
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar escuta' }))

    expect(await titulo('OK Computer')).toBeInTheDocument()
    expect(await coluna()).toHaveTextContent('Disco 3 de 9 · 1 ouvido')

    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(await titulo('Pablo Honey')).toBeInTheDocument()
  })

  it('o último disco completa a jornada, e o foco vai ao título', async () => {
    await comecar()
    await ouvir(...DE_ESTUDIO.slice(0, -1).map((d) => d.id))
    const usuario = abrir('/jornada')
    await titulo('A Moon Shaped Pool')
    await usuario.click(
      screen.getByRole('button', { name: 'Marcar como ouvido' }),
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar escuta' }))

    const completa = within(await painel('Jornada'))
    expect(
      await completa.findByRole('heading', { name: 'Jornada completa' }),
    ).toHaveFocus()
    expect(
      completa.getByText('Você ouviu os 9 discos do modo Essencial.'),
    ).toBeInTheDocument()
  })
})

describe('jornada completa (decisão 0021)', () => {
  it('oferece o modo maior, que continua a jornada', async () => {
    await comecar()
    await ouvir(...DE_ESTUDIO.map((d) => d.id))
    const usuario = abrir('/jornada')
    await titulo('Jornada completa')
    await usuario.click(
      await screen.findByRole('button', {
        name: /^Continuar no modo Completo/,
      }),
    )
    await waitFor(async () =>
      expect((await banco.jornadas.get(RADIOHEAD))?.modo).toBe('completo'),
    )
    expect(
      await screen.findByRole('button', { name: 'Marcar como ouvido' }),
    ).toBeInTheDocument()
  })

  it('só com abandonados, diz quantos', async () => {
    await comecar()
    await ouvir(...DE_ESTUDIO.slice(1).map((d) => d.id))
    await registro.definirSituacao(
      {
        albumId: PABLO_HONEY,
        titulo: 'Pablo Honey',
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: 1993,
      },
      'abandonado',
    )
    abrir('/jornada')
    expect(
      await screen.findByText(
        'Você ouviu 8 de 9 discos do modo Essencial, e 1 está como Abandonado.',
      ),
    ).toBeInTheDocument()
  })
})

describe('trocar de modo e parar (história 27, decisão 0021)', () => {
  it('trocar de modo muda o total e mantém as escutas', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    const usuario = abrir('/jornada')
    await usuario.click(await screen.findByRole('radio', { name: /^Completo/ }))
    await waitFor(async () =>
      expect(await coluna()).not.toHaveTextContent('de 9'),
    )
    expect(await coluna()).toHaveTextContent('1 ouvido')
  })

  it('Parar jornada tira o progresso; Desfazer devolve', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    const usuario = abrir('/jornada')
    await usuario.click(
      await screen.findByRole('button', { name: 'Parar jornada' }),
    )
    expect(
      await screen.findByRole('button', { name: 'Começar jornada' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Jornada de Radiohead parada. Suas escutas continuam guardadas.',
      ),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(await coluna()).toHaveTextContent('Disco 2 de 9 · 1 ouvido')
  })
})

describe('Ouvir no Spotify no disco da vez (histórias 34 e 36)', () => {
  const linkNaColuna = async () =>
    within(await coluna()).findByRole('link', { name: /^Ouvir no Spotify/ })

  it('abre o mesmo disco em digital, sem aviso', async () => {
    await comecar()
    await ouvir(PABLO_HONEY, THE_BENDS)
    abrir()
    expect(await linkNaColuna()).toHaveAttribute(
      'href',
      'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
    )
    expect(await coluna()).not.toHaveTextContent('O link abre')
  })

  it('quando o link é de outra edição, diz qual', async () => {
    // As edições do Surfer Rosa, que só tem link no remaster de 2007.
    responderEdicoes({ [PABLO_HONEY]: edicoesSurferRosa })
    await comecar()
    abrir()
    await linkNaColuna()
    expect(await coluna()).toHaveTextContent('O link abre o remaster de 2007.')
  })

  it('sem link no MusicBrainz, diz isso e não mostra botão nem busca', async () => {
    await comecar()
    abrir()
    expect(
      await within(await coluna()).findByText(
        'O MusicBrainz não tem o link deste disco no Spotify.',
      ),
    ).toBeInTheDocument()
    expect(
      within(await coluna()).queryByRole('link', { name: /Spotify/ }),
    ).not.toBeInTheDocument()
  })

  it('com o MusicBrainz fora, oferece tentar de novo', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.html('<html>Em manutenção</html>'),
      ),
    )
    await comecar()
    const usuario = abrir()
    const tentar = await within(await coluna()).findByRole('button', {
      name: 'Buscar de novo o link do Spotify',
    })
    responderEdicoes({ [PABLO_HONEY]: edicoesOkComputer })
    await usuario.click(tentar)
    expect(await linkNaColuna()).toBeInTheDocument()
  })
})
