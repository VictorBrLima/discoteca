// Os discos da Apple para quem não tem nenhum no MusicBrainz, e a mensagem de
// primeira visita (decisão 0080).
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ambienteDoModo } from '../../src/ambiente'
import { criarApple } from '../../src/api/apple'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { comLoja } from '../../src/api/comLoja'
import { criarIndice } from '../../src/api/indice'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import { App } from '../../src/App'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { idDaLoja } from '../../src/dominio/loja'
import type { ServicoDeConta } from '../../src/conta/tipos'
import { criarRoteador } from '../../src/rotas'
import { irPara, rotaAtual } from '../endereco'
import artistas from '../fixtures/apple/artistas-alberto-salgado.json'
import discos from '../fixtures/apple/discos-alberto-salgado.json'
import tutorial from '../fixtures/apple/disco-tutorial-de-ebo.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { CorrecoesFalsas } from '../dados/correcoesFalsas'
import { ANA, contaFalsa } from './contaFalsa'

// O jsdom não abre imagens.
vi.mock('../../src/telas/completar/prepararFoto', () => ({
  prepararFoto: async () => 'data:image/jpeg;base64,/9j/4AAQ',
}))

const ALBERTO = '68b2a83f-6a7c-4a90-bee8-028784ab59c9'
const EBO = idDaLoja('disco', 1760245004)
const NO_MB = '11111111-1111-4111-8111-111111111111'
const MB = 'https://musicbrainz.org/ws/2'

let cache: Cache
let banco: BancoDoUsuario
let noMB: object[]
/** Solta a resposta da discografia do MusicBrainz. */
let soltar: () => void
let espera: Promise<void>

beforeEach(() => {
  cache = new Cache(`teste-apple-${crypto.randomUUID()}`)
  banco = new BancoDoUsuario(`teste-apple-usuario-${crypto.randomUUID()}`)
  noMB = []
  espera = Promise.resolve()
  servidor.use(
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get(`${MB}/artist`, () =>
      HttpResponse.json({
        artists: [{ id: ALBERTO, name: 'Alberto Salgado', score: 100 }],
      }),
    ),
    http.get(`${MB}/artist/:id`, () =>
      HttpResponse.json({
        id: ALBERTO,
        name: 'Alberto Salgado',
        country: 'BR',
        type: 'Person',
      }),
    ),
    http.get(`${MB}/release-group/:id`, () =>
      HttpResponse.json({
        id: NO_MB,
        title: 'Tutorial de Ebó',
        'primary-type': 'Album',
        'artist-credit': [
          {
            name: 'Alberto Salgado',
            artist: { id: ALBERTO, name: 'Alberto Salgado' },
          },
        ],
      }),
    ),
    http.get(`${MB}/release`, () =>
      HttpResponse.json({ 'release-count': 0, releases: [] }),
    ),
    http.get(`${MB}/release-group`, async () => {
      await espera
      return HttpResponse.json({
        'release-group-count': noMB.length,
        'release-groups': noMB,
      })
    }),
    http.get('https://itunes.apple.com/search', () =>
      HttpResponse.json(artistas),
    ),
    http.get('https://itunes.apple.com/lookup', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('entity') === 'song'
          ? tutorial
          : discos,
      ),
    ),
    http.get('https://query.wikidata.org/sparql', () =>
      HttpResponse.json({ results: { bindings: [] } }),
    ),
    http.get('https://www.wikidata.org/w/api.php', () =>
      HttpResponse.json({ entities: {} }),
    ),
    http.get('https://api.listenbrainz.org/*', () => HttpResponse.json([])),
    http.post('https://api.listenbrainz.org/*', () => HttpResponse.json([])),
  )
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function abrirApp(
  caminho: string,
  aindaNaoTem = false,
  conta?: ServicoDeConta,
) {
  irPara(caminho)
  const cliente = criarCliente({ cache, filas: {}, esperaBaseMs: 0 })
  const apple = criarApple(cliente, cache)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      conta={conta}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: comLoja(criarMusicBrainz(cliente), apple),
        apple,
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
        listenbrainz: criarListenBrainz(cliente),
        catalogo: {
          buscar: async () => [],
          aindaNaoTem: async () => aindaNaoTem,
        },
      }}
    />,
  )
  return userEvent.setup()
}

it('o artista sem discos no MusicBrainz mostra os da Apple, com o selo e as capas', async () => {
  const usuario = abrirApp(`/artista/${ALBERTO}`)
  const ebo = await screen.findByRole('link', { name: /^Tutorial de Ebó/ })
  expect(
    screen.getByRole('link', { name: 'Ouvir no Apple Music: Alberto Salgado' }),
  ).toHaveAttribute(
    'href',
    expect.stringMatching(/^https:\/\/geo\.music\.apple\.com\/artist\/\d+$/),
  )
  await waitFor(() =>
    expect(ebo.querySelector('img')?.getAttribute('src')).toMatch(
      /mzstatic\.com.*\/250x250bb\.jpg$/,
    ),
  )
  await usuario.click(ebo)
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Tutorial de Ebó' }),
  ).toBeVisible()
  expect(
    await screen.findByRole('link', {
      name: 'Ouvir no Apple Music: Tutorial de Ebó',
    }),
  ).toHaveAttribute('href', 'https://geo.music.apple.com/album/1760245004')
  const faixas = await screen.findByRole('region', { name: 'Faixas' })
  await waitFor(() =>
    expect(within(faixas).getAllByRole('listitem')).toHaveLength(10),
  )
})

it('longe do selo, a capa da Apple é a gerada', async () => {
  await criarRegistro(banco).darNota(
    {
      albumId: EBO,
      titulo: 'Tutorial de Ebó',
      artista: 'Alberto Salgado',
      artistaId: ALBERTO,
      ano: 2024,
    },
    4,
  )
  abrirApp('/biblioteca')
  expect((await screen.findAllByText('Tutorial de Ebó'))[0]).toBeVisible()
  expect(document.querySelector('img[src*="mzstatic"]')).toBeNull()
})

it('o disco que entrou no MusicBrainz leva a página e a nota para lá', async () => {
  await criarRegistro(banco).darNota(
    {
      albumId: EBO,
      titulo: 'Tutorial de Ebó',
      artista: 'Alberto Salgado',
      artistaId: ALBERTO,
      ano: 2024,
    },
    4,
  )
  noMB = [{ id: NO_MB, title: 'Tutorial de Ebó', 'primary-type': 'Album' }]
  abrirApp(`/album/${EBO}`)
  await waitFor(() => expect(rotaAtual()).toBe(`/album/${NO_MB}`))
  expect(await banco.biblioteca.get(NO_MB)).toMatchObject({ nota: 4 })
  expect(await banco.biblioteca.get(EBO)).toBeUndefined()
})

it('na primeira visita a espera diz isso, e some quando os discos chegam', async () => {
  espera = new Promise((r) => (soltar = r))
  abrirApp(`/artista/${ALBERTO}`, true)
  const frase = 'Você é a primeira pessoa a abrir este artista na Discoteca.'
  expect(
    await screen.findByText(frase, {}, { timeout: 3000 }),
  ).toBeInTheDocument()
  soltar()
  expect(
    await screen.findByRole('link', { name: /^Tutorial de Ebó/ }),
  ).toBeVisible()
  expect(screen.queryByText(frase)).toBeNull()
})

it('num artista que já está guardado, a espera não fala em primeira visita', async () => {
  espera = new Promise((r) => (soltar = r))
  abrirApp(`/artista/${ALBERTO}`)
  await screen.findByText('Carregando os discos…', {
    selector: '[role=status]',
  })
  await new Promise((r) => setTimeout(r, 800))
  expect(screen.queryByText(/primeira pessoa/)).toBeNull()
  soltar()
})

describe('completar o artista (decisão 0088)', () => {
  let comunidade: ComunidadeFalsa
  let correcoes: CorrecoesFalsas
  const PROVA = 'https://exemplo.com/entrevista'

  beforeEach(async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    comunidade = new ComunidadeFalsa(ANA.id)
    comunidade.perfis.push({ id: ANA.id, arroba: 'ana' })
    correcoes = new CorrecoesFalsas()
  })
  const abrir = (caminho: string, dentro: typeof ANA | null = ANA) =>
    abrirApp(caminho, false, contaFalsa(dentro, comunidade, correcoes).servico)
  const aceita = {
    albumId: ALBERTO,
    artistaId: ALBERTO,
    retrato: { titulo: 'Alberto Salgado', artista: 'Alberto Salgado' },
    prova: PROVA,
    estado: 'aceita' as const,
    criadaEm: '2026-12-20T10:00:00.000Z',
    minha: false,
    arroba: 'bia',
  }

  it('o convite diz o que falta, e a biografia vai para a fila', async () => {
    const usuario = abrir(`/artista/${ALBERTO}/discografia`)
    const convite = await screen.findByRole('region', {
      name: 'Faltam informações sobre Alberto Salgado',
    })
    expect(convite).toHaveTextContent(
      'ainda não tem a foto, a biografia, a data de nascimento, a origem, o gênero e a data original dos discos.',
    )
    await usuario.click(
      within(convite).getByRole('link', { name: 'Completar informações' }),
    )
    await usuario.click(await screen.findByRole('link', { name: /^Biografia/ }))
    const texto = await screen.findByLabelText('Texto')
    await usuario.type(texto, 'Curto.')
    await usuario.click(
      screen.getByRole('button', { name: 'Enviar para análise' }),
    )
    expect(screen.getByRole('alert')).toHaveTextContent('pelo menos 80 letras')
    expect(texto).toHaveFocus()
    await usuario.clear(texto)
    const bio = 'Compositor e cantor de Brasília. '.repeat(3).trim()
    await usuario.type(texto, bio)
    await usuario.type(screen.getByLabelText('Link que prova'), PROVA)
    await usuario.click(
      screen.getByRole('button', { name: 'Enviar para análise' }),
    )
    expect(await screen.findByText('Enviada, em análise')).toBeVisible()
    expect(screen.getByText('1 de 6 partes enviadas')).toBeVisible()
    expect(screen.queryByRole('link', { name: /^Biografia/ })).toBeNull()
    expect(correcoes.todas).toMatchObject([
      {
        campo: 'artista_bio',
        valor: { texto: bio },
        albumId: ALBERTO,
        artistaId: ALBERTO,
        prova: PROVA,
      },
    ])
    // A lista não ficou duas vezes no caminho.
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Voltar para Alberto Salgado',
      }),
    )
    expect(
      await screen.findByText(
        /Você enviou a biografia\. .*Ainda falta: a foto/,
      ),
    ).toBeVisible()
  })

  it('sem o @, a foto espera a pessoa escolher um', async () => {
    comunidade.perfis = []
    const usuario = abrir(`/completar/${ALBERTO}/foto`)
    await usuario.upload(
      await screen.findByLabelText('Escolher foto'),
      new File(['x'], 'foto.png', { type: 'image/png' }),
    )
    expect(await screen.findByAltText(/A foto escolhida/)).toBeVisible()
    await usuario.type(
      screen.getByLabelText('Nome de quem fotografou'),
      'Ana Souza',
    )
    await usuario.click(
      screen.getByRole('radio', { name: 'A foto tem licença livre' }),
    )
    const enviar = screen.getByRole('button', { name: 'Enviar para análise' })
    await usuario.click(enviar)
    expect(screen.getByRole('alert')).toHaveTextContent('mostra a licença')
    await usuario.click(screen.getByRole('radio', { name: /Eu tirei a foto/ }))
    await usuario.click(enviar)
    await usuario.click(
      await screen.findByRole('button', { name: 'Guardar e enviar' }),
    )
    expect(await screen.findByText('Enviada, em análise')).toBeVisible()
    const [foto] = correcoes.todas
    expect(foto).toMatchObject({
      campo: 'artista_foto',
      valor: { origem: 'propria', credito: 'Ana Souza' },
      prova: '',
    })
    expect(correcoes.fotos.get(foto.id)).toBe('/9j/4AAQ')
  })

  it('as datas vão uma por disco, só as preenchidas', async () => {
    const usuario = abrir(`/completar/${ALBERTO}/discos`)
    await usuario.type(
      await screen.findByLabelText(/^Tutorial de Ebó/),
      '31/2/2024',
    )
    await usuario.type(screen.getByLabelText('Link que prova'), PROVA)
    const enviar = screen.getByRole('button', { name: 'Enviar para análise' })
    await usuario.click(enviar)
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva uma data')
    const campo = screen.getByLabelText(/^Tutorial de Ebó/)
    await usuario.clear(campo)
    await usuario.type(campo, '9/8/2023')
    await usuario.click(enviar)
    await waitFor(() =>
      expect(correcoes.todas).toMatchObject([
        {
          campo: 'disco_data',
          valor: { data: '2023-08-09' },
          albumId: EBO,
          artistaId: ALBERTO,
        },
      ]),
    )
  })

  it('diz quantas datas foram quando o envio para no meio', async () => {
    correcoes.cabem = 1
    const usuario = abrir(`/completar/${ALBERTO}/discos`)
    await usuario.type(await screen.findByLabelText(/^Tutorial de Ebó/), '2023')
    await usuario.type(screen.getByLabelText(/^Além do Quintal/), '2013')
    await usuario.type(screen.getByLabelText('Link que prova'), PROVA)
    await usuario.click(
      screen.getByRole('button', { name: 'Enviar para análise' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '1 de 2 datas foram enviadas. As que faltam continuam aqui. Você tem 50',
    )
    expect(correcoes.todas).toHaveLength(1)
  })

  it('sem conseguir ler o que falta, avisa e deixa tentar de novo', async () => {
    correcoes.foraDoAr = true
    const usuario = abrir(`/completar/${ALBERTO}`)
    const tentar = await screen.findByRole('button', {
      name: /Tentar de novo/,
    })
    correcoes.foraDoAr = false
    await usuario.click(tentar)
    expect(
      await screen.findByRole('link', { name: /^Biografia/ }),
    ).toBeVisible()
  })

  it('o que foi aceito aparece na página, na ordem certa', async () => {
    correcoes.fotos.set('f', '/9j/4AAQ')
    correcoes.todas = [
      {
        ...aceita,
        id: 'f',
        campo: 'artista_foto',
        valor: { origem: 'livre', credito: 'Rui Paz', url: PROVA },
      },
      {
        ...aceita,
        id: 'b',
        campo: 'artista_bio',
        valor: { texto: 'Um parágrafo.\n\nOutro parágrafo.' },
      },
      { ...aceita, id: 'g', campo: 'artista_genero', valor: { nome: 'MPB' } },
      {
        ...aceita,
        id: 'o',
        campo: 'artista_origem',
        valor: { nome: 'Brasília' },
      },
      { ...aceita, id: 'i', campo: 'artista_inicio', valor: { data: '1980' } },
      {
        ...aceita,
        id: 'd',
        albumId: EBO,
        campo: 'disco_data',
        valor: { data: '2001-02-03' },
      },
    ]
    const usuario = abrir(`/artista/${ALBERTO}`)
    const ficha = await screen.findByRole('complementary', {
      name: 'Ficha do artista',
    })
    await waitFor(() => expect(ficha).toHaveTextContent('Nascimento1980'))
    expect(ficha).toHaveTextContent('OrigemBrasília')
    expect(ficha).toHaveTextContent('GênerosMPB')
    expect(
      await screen.findByAltText('Foto de Alberto Salgado'),
    ).toHaveAttribute('src', 'data:image/jpeg;base64,/9j/4AAQ')
    expect(
      screen.getByRole('link', { name: 'com licença livre' }),
    ).toHaveAttribute('href', PROVA)
    expect(
      await screen.findByRole('link', {
        name: /^Tutorial de Ebó, disco 1, 2001/,
      }),
    ).toBeVisible()
    await usuario.click(screen.getByRole('tab', { name: 'Biografia' }))
    expect(await screen.findByText('Outro parágrafo.')).toBeVisible()
    // Ainda faltam as datas dos outros discos.
    expect(
      await screen.findByText(/ainda não tem a data original dos discos\./),
    ).toBeVisible()
  })

  it('o adm confere cada informação, junta sob o artista', async () => {
    correcoes.papel = 'adm'
    correcoes.fotos.set('f', '/9j/4AAQ')
    correcoes.todas = [
      {
        ...aceita,
        id: 'f',
        estado: 'pendente',
        campo: 'artista_foto',
        valor: { origem: 'propria', credito: 'Bia Lima' },
        prova: '',
      },
      {
        ...aceita,
        id: 'g',
        estado: 'pendente',
        campo: 'artista_genero',
        valor: { nome: 'MPB' },
      },
    ]
    const usuario = abrir('/correcoes/fila')
    expect(await screen.findByText(/^2 informações/)).toBeVisible()
    expect(
      await screen.findByAltText('Foto enviada de Alberto Salgado'),
    ).toBeVisible()
    await usuario.click(
      screen.getByRole('button', {
        name: 'Aceitar o gênero de Alberto Salgado',
      }),
    )
    expect(await screen.findByText(/^1 informação/)).toBeVisible()
    expect(correcoes.todas.map((c) => c.estado)).toEqual(['pendente', 'aceita'])
  })

  it('sem conta, o convite aparece e o formulário pede para entrar', async () => {
    const usuario = abrir(`/artista/${ALBERTO}`, null)
    await usuario.click(
      await screen.findByRole('link', { name: 'Completar informações' }),
    )
    expect(await screen.findByRole('button', { name: /Google/ })).toBeVisible()
  })
})
