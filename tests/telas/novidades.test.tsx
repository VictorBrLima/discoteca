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
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import emAltaAlbuns from '../fixtures/listenbrainz/em-alta-albuns.json'
import indiceTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ANA, contaFalsa } from './contaFalsa'
import { irPara } from '../endereco'

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  cache = new Cache('teste-novidades-tela')
  banco = new BancoDoUsuario(`teste-novidades-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/release', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('query')?.startsWith('country:BR')
          ? { releases: [EDICAO_BR, { ...EDICAO_BR, id: 'r2' }, AO_VIVO] }
          : { releases: [] },
      ),
    ),
    http.get('https://musicbrainz.org/ws/2/release-group', () =>
      HttpResponse.json({ 'release-groups': [] }),
    ),
    http.get(EM_ALTA_POR_PAIS, () => HttpResponse.json(ARQUIVO)),
    http.get(
      'https://api.listenbrainz.org/1/stats/sitewide/release-groups',
      () => HttpResponse.json(emAltaAlbuns),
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

function abrir(hash: string, conta?: ServicoDeConta) {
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
      conta={conta}
    />,
  )
  return userEvent.setup()
}

const EM_ALTA_POR_PAIS = new URL('/dados/em-alta.json', location.href).href
const ARQUIVO = {
  geradoEm: '2026-12-22T09:00:00.000Z',
  paises: [
    {
      codigo: 'br',
      nome: 'Brasil',
      albuns: [
        {
          posicao: 3,
          albumId: 'g-br-1',
          titulo: 'Disco Brasileiro',
          artista: 'Artista BR',
          artistaId: 'art-br',
          grupos: ['grupo-br'],
        },
        {
          posicao: 4,
          albumId: 'g-br-2',
          titulo: 'Outro da Mesma',
          artista: 'Artista BR',
          artistaId: 'art-br',
        },
        {
          posicao: 7,
          albumId: 'g-br-3',
          titulo: 'Disco do Grupo',
          artista: 'Grupo BR',
          artistaId: 'grupo-br',
        },
      ],
    },
  ],
}
const EDICAO_BR = {
  id: 'r1',
  score: 100,
  date: '2026-12-10',
  'artist-credit': [{ name: 'Cantora Nova' }],
  'release-group': {
    id: 'g-lancado',
    title: 'Álbum de Dezembro',
    'primary-type': 'Album',
  },
}
const AO_VIVO = {
  ...EDICAO_BR,
  id: 'r3',
  'release-group': {
    id: 'g-ao-vivo',
    title: 'Ao Vivo em Algum Lugar',
    'primary-type': 'Album',
    'secondary-types': ['Live'],
  },
}

const secao = async (nome: string) =>
  within(await screen.findByRole('region', { name: nome }))

describe('Novidades (Fase 6)', () => {
  it('o Voltar leva a Buscar, de um link direto ou pelo caminho', async () => {
    const usuario = abrir('/novidades')
    await usuario.click(
      await screen.findByRole('link', { name: 'Voltar para Buscar' }),
    )
    await screen.findByRole('heading', { level: 1, name: 'Buscar' })

    const portas = within(screen.getByRole('main'))
    await usuario.click(portas.getByRole('link', { name: /^Novidades/ }))
    await usuario.click(
      await screen.findByRole('button', { name: 'Voltar para Buscar' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Buscar' }),
    ).toBeInTheDocument()
  })

  it('Em alta: o mundo pelo ListenBrainz e cada país pelo arquivo do dia', async () => {
    const usuario = abrir('/novidades')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Novidades' }),
    ).toBeInTheDocument()
    const emAlta = await secao('Em alta')
    // Abre no Brasil, com um disco por artista ou grupo, e diz de onde vem.
    expect(
      await emAlta.findByRole('link', { name: 'Disco Brasileiro' }),
    ).toHaveAttribute('href', '/album/g-br-1')
    expect(
      emAlta
        .getAllByRole('button', { pressed: true })
        .map((b) => b.textContent),
    ).toEqual(['Brasil'])
    expect(emAlta.getAllByRole('listitem')).toHaveLength(1)
    // O 3º da Apple é o primeiro que a Discoteca tem (decisão 0104).
    expect(emAlta.getByRole('listitem')).toHaveTextContent(/^1º/)
    expect(emAlta.getByText(/na Apple Music no Brasil/)).toBeInTheDocument()
    expect(emAlta.getByText(/Atualizado em 22 de dezembro/)).toBeInTheDocument()
    await usuario.click(emAlta.getByRole('button', { name: 'Portugal' }))
    expect(
      await emAlta.findByText('O ranking em Portugal não veio hoje.'),
    ).toBeInTheDocument()
    await usuario.click(emAlta.getByRole('button', { name: 'Mundo' }))
    expect(await emAlta.findAllByText('BTS')).toHaveLength(1)
    expect(emAlta.getByText(/por quem usa o ListenBrainz/)).toBeInTheDocument()
  })

  it('sem o arquivo do dia, o Em alta do país avisa', async () => {
    servidor.use(
      http.get(EM_ALTA_POR_PAIS, () => new HttpResponse(null, { status: 404 })),
    )
    abrir('/novidades')
    const emAlta = await secao('Em alta')
    expect(
      await emAlta.findByText(
        /ranking por país de hoje ainda não está disponível/,
      ),
    ).toBeInTheDocument()
  })

  it('Lançamentos: sem artistas, abre no Brasil, só com álbuns de estúdio, sem repetir', async () => {
    const usuario = abrir('/novidades')
    const lancamentos = await secao('Lançamentos')
    expect(lancamentos.getByRole('button', { name: 'Brasil' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      await lancamentos.findByRole('link', { name: 'Álbum de Dezembro' }),
    ).toHaveAttribute('href', '/album/g-lancado')
    expect(lancamentos.getAllByRole('listitem')).toHaveLength(1)
    await usuario.click(
      lancamentos.getByRole('button', { name: 'Seus artistas' }),
    )
    expect(lancamentos.getByText(/Siga um artista/)).toBeInTheDocument()
    expect(lancamentos.queryByText('Ao Vivo em Algum Lugar')).toBeNull()
  })

  it('Saia da caixa traz seis discos das trilhas', async () => {
    abrir('/novidades')
    const caixa = await secao('Saia da caixa')
    expect(caixa.getAllByText(/^Da trilha /)).toHaveLength(6)
    expect(
      caixa.getByRole('link', { name: 'Ver as trilhas de gênero' }),
    ).toHaveAttribute('href', '/trilhas')
  })

  it('Artistas que você segue: deixar de seguir tem Desfazer', async () => {
    await registro.alternarSeguir('art-1', 'Gal Costa')
    const usuario = abrir('/novidades')
    const seguidos = await secao('Artistas que você segue')
    expect(
      await seguidos.findByRole('link', { name: 'Gal Costa' }),
    ).toHaveAttribute('href', '/artista/art-1')
    await usuario.click(
      seguidos.getByRole('button', { name: 'Deixar de seguir Gal Costa' }),
    )
    expect(
      await seguidos.findByText('Você ainda não segue nenhum artista.'),
    ).toBeInTheDocument()
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    expect(
      await seguidos.findByRole('link', { name: 'Gal Costa' }),
    ).toBeInTheDocument()
  })

  it('os discos novos ainda não vistos aparecem no topo e no Início (Fase 7)', async () => {
    await banco.configuracoes.put({
      chave: 'lancamentosAvisados',
      valor: {
        conferidoEm: '2026-12-23T12:00:00.000Z',
        avisos: [
          {
            albumId: 'g-novo',
            titulo: 'Disco Recém-Saído',
            artista: 'Gal Costa',
            artistaId: 'art-1',
            data: '2026-12-20',
            achadoEm: '2026-12-23T12:00:00.000Z',
          },
        ],
      },
    })
    const usuario = abrir('/')
    await usuario.click(
      await screen.findByRole('link', {
        name: 'Ver as novidades, 1 disco novo',
      }),
    )
    const desde = await secao('Saiu desde sua última visita')
    expect(
      desde.getByRole('link', { name: 'Disco Recém-Saído' }),
    ).toHaveAttribute('href', '/album/g-novo')
    expect(
      desde.getByText('1 disco novo de quem você segue.'),
    ).toBeInTheDocument()
    await waitFor(async () => {
      const guardado = (await banco.configuracoes.get('lancamentosAvisados'))
        ?.valor as { avisos: { vistoEm?: string }[] }
      expect(guardado.avisos[0].vistoEm).toBeDefined()
    })
    // Visto, o aviso continua na tela até sair dela.
    expect(
      screen.getByRole('region', { name: 'Saiu desde sua última visita' }),
    ).toBeInTheDocument()
  })
})

describe('Em alta na Discoteca (Fase 9)', () => {
  it('com conta, os discos que mais gente registrou, na ordem', async () => {
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    const comunidade = new ComunidadeFalsa(ANA.id)
    comunidade.alta = [
      {
        albumId: 'g-alta-1',
        retrato: {
          albumId: 'g-alta-1',
          titulo: 'Clube da Esquina',
          artista: 'Milton Nascimento',
          artistaId: 'milton',
          ano: 1972,
        },
        pessoas: 4,
      },
    ]
    abrir('/novidades', contaFalsa(ANA, comunidade).servico)
    const secao = await screen.findByRole('region', {
      name: 'Em alta na Discoteca',
    })
    expect(
      within(secao).getByRole('link', { name: 'Clube da Esquina' }),
    ).toHaveAttribute('href', '/album/g-alta-1')
    expect(within(secao).getByText('4 pessoas ouviram')).toBeInTheDocument()
  })

  it('sem conta, a seção não aparece', async () => {
    abrir('/novidades')
    await screen.findByRole('heading', { level: 1, name: 'Novidades' })
    expect(
      screen.queryByRole('region', { name: 'Em alta na Discoteca' }),
    ).toBeNull()
  })
})
