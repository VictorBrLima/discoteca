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
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { criarRoteador } from '../../src/rotas'
import { gruposDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import { servidor } from '../msw/servidor'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const DISCOS = discosDaDiscografia(gruposDaRadiohead)
const ESTUDIO = DISCOS.filter((d) => d.tipo === 'estudio')
const OK_COMPUTER = ESTUDIO[2].id

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  cache = new Cache('teste-inicio')
  banco = new BancoDoUsuario(`teste-inicio-usuario-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get('https://musicbrainz.org/ws/2/release', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('release-group') === OK_COMPUTER
          ? edicoesOkComputer
          : { 'release-count': 0, releases: [] },
      ),
    ),
    http.get('https://musicbrainz.org/ws/2/artist', () =>
      HttpResponse.json({ count: 0, artists: [] }),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', () =>
      HttpResponse.json({ count: 0, 'release-groups': [] }),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(hash = '#/') {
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
      banco={banco}
      busca={{
        indice: criarIndice({ cliente, cache, arquivo: null, base: '/' }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
      }}
    />,
  )
  return userEvent.setup()
}

/** Uma jornada de um disco só, com o nome do disco no do artista. */
const comecarOutra = (artista: string) =>
  registro.comecarJornada({
    artistaId: `id-${artista}`,
    nome: artista,
    modo: 'essencial',
    discos: [
      {
        id: `disco-${artista}`,
        titulo: `Disco de ${artista}`,
        data: '1990',
        tipo: 'estudio',
      },
    ],
  })
const comecarRadiohead = () =>
  registro.comecarJornada({
    artistaId: RADIOHEAD,
    nome: 'Radiohead',
    modo: 'essencial',
    discos: DISCOS,
  })
const ouvir = async (ids: string[]) => {
  for (const albumId of ids)
    await registro.registrarEscuta(
      {
        albumId,
        titulo: albumId,
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: null,
      },
      { data: '2026-12-01' },
    )
}
const lista = async () =>
  within(await screen.findByRole('region', { name: 'Continue sua jornada' }))
/** O nome de cada artista, na ordem dos cards. */
const artistas = async () =>
  (await lista())
    .getAllByRole('listitem')
    .map((li) => within(li).getAllByRole('link')[0].textContent)

describe('Continue sua jornada (história 80)', () => {
  it('mostra o próximo disco, a posição e os links para o artista, o disco e o Spotify', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
    abrir()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Continue sua jornada',
      }),
    ).toBeInTheDocument()
    const card = within((await lista()).getByRole('listitem'))
    expect(card.getByRole('link', { name: 'Radiohead' })).toHaveAttribute(
      'href',
      `#/artista/${RADIOHEAD}`,
    )
    expect(card.getByRole('link', { name: 'OK Computer' })).toHaveAttribute(
      'href',
      `#/album/${OK_COMPUTER}`,
    )
    expect(card.getByText('1997 · Disco 3 de 9')).toBeInTheDocument()
    expect(
      await card.findByRole('link', { name: 'Ouvir no Spotify: OK Computer' }),
    ).toHaveAttribute(
      'href',
      'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
    )
  })

  describe('a edição e o link escolhidos no álbum (decisão 0024)', () => {
    const retrato = {
      albumId: OK_COMPUTER,
      titulo: 'OK Computer',
      artista: 'Radiohead',
      artistaId: RADIOHEAD,
      ano: 1997,
    }
    const ORIGINAL = '1834eae1-741b-3c03-9ca5-0df3decb43ea'
    const OKNOTOK = 'd7881c68-914a-4da3-8a7d-be89f0201307'
    const colar = (edicaoId: string) =>
      registro.colarLink(
        { albumId: OK_COMPUTER, edicaoId, equivalentes: [edicaoId] },
        'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC',
      )
    async function linkDoCard() {
      await comecarRadiohead()
      await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
      abrir()
      const link = await (
        await lista()
      ).findByRole('link', { name: 'Ouvir no Spotify: OK Computer' })
      return link.getAttribute('href')
    }

    it('o botão abre a edição preferida', async () => {
      await registro.preferirEdicao(retrato, OKNOTOK)
      expect(await linkDoCard()).toBe(
        'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ',
      )
    })

    it('o link colado vence o do MusicBrainz', async () => {
      await colar(ORIGINAL)
      expect(await linkDoCard()).toBe(
        'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC',
      )
    })

    it('o link colado em outra edição não muda o botão', async () => {
      await colar(OKNOTOK)
      expect(await linkDoCard()).toBe(
        'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
      )
    })

    it('a edição preferida sem link diz isso, sem abrir outra', async () => {
      const miniDisc = edicoesOkComputer.releases.find(
        (e) => e.media[0].format === 'MiniDisc',
      )!
      await registro.preferirEdicao(retrato, miniDisc.id)
      await comecarRadiohead()
      await ouvir(ESTUDIO.slice(0, 2).map((d) => d.id))
      abrir()
      const card = await lista()
      expect(
        await card.findByText(
          'A edição que você escolheu não tem link no Spotify.',
        ),
      ).toBeInTheDocument()
      expect(card.queryByRole('link', { name: /Spotify/ })).toBeNull()
    })
  })

  it('sem jornada, explica o ritual', async () => {
    abrir()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Continue sua jornada' }),
    ).not.toBeInTheDocument()
  })

  it('a jornada completa sai da lista (decisão 0021)', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Pixies')
    abrir()
    expect(await artistas()).toEqual(['Pixies'])
  })

  it('a completa fica numa lista abaixo, com link para a aba Jornada', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Pixies')
    abrir()
    const completas = within(
      await screen.findByRole('region', { name: 'Jornada completa' }),
    )
    expect(completas.getAllByRole('listitem')).toHaveLength(1)
    expect(completas.getByRole('heading', { level: 2 })).toBeInTheDocument()
    expect(completas.getByRole('link', { name: 'Radiohead' })).toHaveAttribute(
      'href',
      `#/artista/${RADIOHEAD}/jornada`,
    )
    expect(
      completas.getByText('Essencial · 9 de 9 ouvidos'),
    ).toBeInTheDocument()
  })

  it('só com completas, elas são o título, com o convite para outro artista', async () => {
    await comecarRadiohead()
    await ouvir(ESTUDIO.map((d) => d.id))
    await comecarOutra('Pixies')
    await ouvir(['disco-Pixies'])
    const usuario = abrir()
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Jornadas completas',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Disco por disco')).not.toBeInTheDocument()

    await usuario.click(
      screen.getByRole('button', { name: 'Buscar um artista' }),
    )
    expect(
      screen.getByRole('combobox', { name: 'Buscar artistas e álbuns' }),
    ).toHaveFocus()
  })

  it('a mexida por último vem primeiro; passando de três, mostra o resto num toque', async () => {
    for (const nome of ['A', 'B', 'C', 'D']) {
      await comecarOutra(nome)
      // A ordem sai da hora da gravação, em milissegundos.
      await new Promise((r) => setTimeout(r, 3))
    }
    const usuario = abrir()
    expect(await artistas()).toEqual(['D', 'C', 'B'])

    await usuario.click(
      screen.getByRole('button', { name: 'Mostrar as 4 jornadas' }),
    )
    expect(await artistas()).toEqual(['D', 'C', 'B', 'A'])
    // O botão sai da tela: o foco vai ao primeiro card que entrou.
    expect(screen.getByRole('link', { name: 'A' })).toHaveFocus()
  })

  it('ao voltar ao Início, o foco vai para o título', async () => {
    await comecarOutra('Pixies')
    const usuario = abrir('#/endereco-que-nao-existe')
    await usuario.click(
      await screen.findByRole('link', { name: 'Voltar ao Início' }),
    )
    const titulo = await screen.findByRole('heading', {
      level: 1,
      name: 'Continue sua jornada',
    })
    await waitFor(() => expect(titulo).toHaveFocus())
  })
})

describe('busca com jornada', () => {
  it('acha o artista da jornada que não está no índice', async () => {
    await comecarOutra('Banda do Bairro')
    const usuario = abrir()
    await usuario.type(
      screen.getByRole('combobox', { name: 'Buscar artistas e álbuns' }),
      'bairro',
    )
    expect(
      await screen.findByRole('option', { name: /Banda do Bairro/ }),
    ).toBeInTheDocument()
  })
})
