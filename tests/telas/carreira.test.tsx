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
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import artistaThom from '../fixtures/musicbrainz/artista-thom-yorke.json'
import {
  gruposDaRadiohead,
  paginasDaRadiohead,
} from '../fixtures/musicbrainz/discografia-radiohead-completa'
import participacoes from '../fixtures/musicbrainz/participacoes-radiohead.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import premios from '../fixtures/wikidata/premios-radiohead.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const THOM = artistaThom.id
const DISCOS = discosDaDiscografia(gruposDaRadiohead)
const DE_ESTUDIO = DISCOS.filter((d) => d.tipo === 'estudio')

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

function responderPremios(resposta: object) {
  servidor.use(
    http.get('https://query.wikidata.org/sparql', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('query')?.includes('P1411')
          ? resposta
          : { results: { bindings: [] } },
      ),
    ),
  )
}

beforeEach(() => {
  cache = new Cache('teste-carreira-tela')
  banco = new BancoDoUsuario(`teste-carreira-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  responderPremios(premios)
  const base = 'https://api.listenbrainz.org/1/popularity'
  servidor.use(
    http.get(`${base}/:caminho/:mbid`, () => HttpResponse.json([])),
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/release', () =>
      HttpResponse.json({ 'release-count': 0, releases: [] }),
    ),
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', ({ params }) =>
      params.mbid === RADIOHEAD
        ? HttpResponse.json(artistaRadiohead)
        : params.mbid === THOM
          ? HttpResponse.json(artistaThom)
          : HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
      const busca = new URL(request.url).searchParams
      const offset = Number(busca.get('offset'))
      if (busca.get('inc') === 'artist-credits')
        return HttpResponse.json(
          offset === 0
            ? participacoes
            : { 'release-group-count': 588, 'release-groups': [] },
        )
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

function abrir(aba = '/carreira') {
  irPara(`/artista/${RADIOHEAD}${aba}`)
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

const retrato = (albumId: string) => ({
  albumId,
  titulo: DISCOS.find((d) => d.id === albumId)!.titulo,
  artista: 'Radiohead',
  artistaId: RADIOHEAD,
  ano: null,
})

/** Começa no Essencial e ouve todos os de estúdio, com as notas dadas. */
async function completar(notas: Record<string, number> = {}) {
  await registro.comecarJornada({
    artistaId: RADIOHEAD,
    nome: 'Radiohead',
    modo: 'essencial',
    discos: DISCOS,
  })
  for (const { id } of DE_ESTUDIO)
    await registro.registrarEscuta(retrato(id), {
      data: '2026-12-01',
      nota: notas[id],
    })
}

const painel = () => screen.findByRole('tabpanel', { name: 'Carreira' })

describe('aba Carreira (F4-1)', () => {
  it('entra entre Jornada e Biografia', async () => {
    abrir()
    const abas = within(
      await screen.findByRole('tablist', { name: 'Seções do artista' }),
    ).getAllByRole('tab')
    expect(abas.map((a) => a.textContent)).toEqual([
      'Visão geral',
      'Discografia',
      'Jornada',
      'Carreira',
      'Biografia',
    ])
    expect(abas[3]).toHaveAttribute('aria-selected', 'true')
  })

  it('mostra os prêmios com a obra premiada', async () => {
    abrir()
    const secao = within(
      await within(await painel()).findByRole('region', {
        name: 'Prêmios da carreira',
      }),
    )
    // Antes da escuta de OK Computer, só os prêmios da carreira.
    expect(
      await secao.findByText('Rock and Roll Hall of Fame'),
    ).toBeInTheDocument()
    expect(
      secao.getByText(
        '2 prêmios e indicações de discos que você ainda não ouviu.',
      ),
    ).toBeInTheDocument()
    expect(secao.queryByText(/Grammy/)).not.toBeInTheDocument()
    expect(secao.queryByText(/OK Computer/)).not.toBeInTheDocument()

    await registro.registrarEscuta(
      retrato(DISCOS.find((d) => d.titulo === 'OK Computer')!.id),
      { data: '2026-12-01' },
    )
    expect(
      await secao.findByText('Grammy Award para álbum do ano'),
    ).toBeInTheDocument()
    expect(secao.getAllByText('Por OK Computer')).toHaveLength(2)
    expect(secao.queryByText(/ainda não ouviu/)).not.toBeInTheDocument()
  })

  it('"Sempre mostrar a crítica" abre também os prêmios', async () => {
    await banco.configuracoes.put({
      chave: 'sempreMostrarCritica',
      valor: true,
    })
    abrir()
    expect(
      await screen.findByText('Grammy Award para álbum do ano'),
    ).toBeInTheDocument()
  })

  it('sem prêmios no Wikidata, diz', async () => {
    responderPremios({ results: { bindings: [] } })
    abrir()
    expect(
      await screen.findByText(
        'A Discoteca não tem prêmios registrados para este artista.',
      ),
    ).toBeInTheDocument()
  })

  it('as participações ficam atrás do filtro de tipo, com o crédito completo', async () => {
    const usuario = abrir()
    const secao = within(
      await screen.findByRole('region', { name: 'Participações' }),
    )
    expect(
      await secao.findByText(/Nenhuma participação em álbum de estúdio/),
    ).toBeInTheDocument()
    await usuario.click(secao.getByRole('button', { name: /^Remixes, / }))
    expect(
      await secao.findByText(/Thom Yorke feat\. Radiohead/),
    ).toBeInTheDocument()
    expect(
      secao.getByRole('link', { name: 'Creep (Very 2021 rmx)' }),
    ).toHaveAttribute('href', expect.stringContaining('/album/'))
  })
})

describe('Estudo do artista (F4-2)', () => {
  it('fica trancado até revelar, e a revelação fica guardada', async () => {
    const usuario = abrir()
    const estudo = within(
      await screen.findByRole('region', { name: 'Estudo do artista' }),
    )
    expect(
      await estudo.findByRole('heading', {
        name: 'O estudo abre ao completar a jornada',
      }),
    ).toBeInTheDocument()
    await usuario.click(
      estudo.getByRole('button', { name: 'Revelar o estudo' }),
    )
    await usuario.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Revelar',
      }),
    )
    expect(
      await estudo.findByRole('heading', { name: 'Momentos de virada' }),
    ).toBeInTheDocument()
    expect(
      await banco.revelacoes.get(`estudo-artista:${RADIOHEAD}`),
    ).toBeDefined()
  })

  it('abre com a jornada completa e mostra as viradas das notas', async () => {
    const [pablo, bends] = DE_ESTUDIO
    await completar({ [pablo.id]: 3, [bends.id]: 5 })
    abrir()
    const estudo = within(
      await screen.findByRole('region', { name: 'Estudo do artista' }),
    )
    const subida = await estudo.findByText(/Sua nota subiu/)
    expect(subida).toHaveTextContent(
      `Em ${bends.titulo}, Sua nota subiu: 3 em ${pablo.titulo}, 5 neste.`,
    )
  })
})

describe('Você completou (F4-3)', () => {
  const completou = async () =>
    within(
      await screen.findByRole('region', { name: 'Você completou Radiohead' }),
    )

  it('ordena o ranking pelas notas, guarda a nova ordem e restaura', async () => {
    const [primeiro, segundo] = DE_ESTUDIO
    await completar({ [primeiro.id]: 4, [segundo.id]: 5 })
    const usuario = abrir('/jornada')
    const bloco = await completou()
    await waitFor(() =>
      expect(bloco.getAllByRole('listitem')[0]).toHaveTextContent(
        segundo.titulo,
      ),
    )
    await usuario.click(
      bloco.getByRole('button', { name: `Descer ${segundo.titulo}` }),
    )
    await waitFor(async () =>
      expect((await banco.rankings.get(RADIOHEAD))?.ordem.slice(0, 2)).toEqual([
        primeiro.id,
        segundo.id,
      ]),
    )
    await waitFor(() =>
      expect(
        bloco.getByRole('button', { name: `Descer ${segundo.titulo}` }),
      ).toHaveFocus(),
    )
    await usuario.click(
      await bloco.findByRole('button', { name: 'Restaurar pelas notas' }),
    )
    await waitFor(async () =>
      expect(await banco.rankings.get(RADIOHEAD)).toBeUndefined(),
    )
    expect(
      bloco.getByRole('heading', { name: 'Ranking da discografia' }),
    ).toHaveFocus()
  })

  it('sem favoritas, a lista Melhores de não dá para criar', async () => {
    await completar()
    abrir('/jornada')
    const bloco = await completou()
    expect(
      await bloco.findByRole('button', { name: 'Criar a lista' }),
    ).toBeDisabled()
  })

  it('cria a lista Melhores de com as favoritas, e depois oferece abrir', async () => {
    await completar()
    const [pablo, bends] = DE_ESTUDIO
    const faixa = (albumId: string, gravacaoId: string, posicao: string) =>
      registro.favoritarFaixa({
        gravacaoId,
        albumId,
        edicaoId: `edicao-${albumId}`,
        retrato: {
          titulo: gravacaoId,
          posicao,
          album: {
            ...retrato(albumId),
            data: DISCOS.find((d) => d.id === albumId)!.data,
          },
        },
      })
    await faixa(bends.id, 'just', '1.7')
    await faixa(pablo.id, 'creep', '1.2')
    const usuario = abrir('/jornada')
    const bloco = await completou()
    await usuario.click(
      await bloco.findByRole('button', { name: 'Criar a lista' }),
    )
    const abrirLista = await bloco.findByRole('link', { name: 'Abrir a lista' })
    const [lista] = await banco.listas.toArray()
    expect(lista.nome).toBe('Melhores de Radiohead')
    expect(abrirLista).toHaveAttribute('href', `/listas/${lista.id}`)
    const itens = await banco.itensLista
      .where('listaId')
      .equals(lista.id)
      .toArray()
    expect(
      itens
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
        .map((i) => i.gravacaoId),
    ).toEqual(['creep', 'just'])
  })

  it('mostra as ramificações: integrantes e os outros grupos deles', async () => {
    await completar()
    abrir('/jornada')
    const bloco = await completou()
    expect(
      await bloco.findByRole('link', {
        name: /The Smile.*Grupo de Thom Yorke/,
      }),
    ).toHaveAttribute('href', expect.stringContaining('/artista/'))
    expect(
      bloco.getByRole('link', { name: /^Thom Yorke\s*Integrante$/ }),
    ).toBeInTheDocument()
  })
})
