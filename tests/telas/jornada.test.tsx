import { render, screen, waitFor, within } from '@testing-library/react'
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
import { guardarIntencao } from '../../src/conta/intencao'
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario, type ModoDaJornada } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { criarRoteador } from '../../src/rotas'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import {
  gruposDaRadiohead,
  paginasDaRadiohead,
} from '../fixtures/musicbrainz/discografia-radiohead-completa'
import faixasPopulares from '../fixtures/listenbrainz/faixas-populares-radiohead-30-primeiras.json'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import edicoesSurferRosa from '../fixtures/musicbrainz/edicoes-surfer-rosa.json'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'
import { ANA, contaFalsa } from './contaFalsa'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const PABLO_HONEY = 'cd76f76b-ff15-3784-a71d-4da3078a6851'
const THE_BENDS = 'b8048f24-c026-3398-b23a-b5e50716cbc7'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const DISCOS = discosDaDiscografia(gruposDaRadiohead)
const DE_ESTUDIO = DISCOS.filter((d) => d.tipo === 'estudio')

let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

/** O que o ListenBrainz responde; sem nada, o artista não tem dados. */
function responderPopulares(faixas: object[] = [], albuns: object[] = []) {
  const base = 'https://api.listenbrainz.org/1/popularity'
  servidor.use(
    http.get(`${base}/top-recordings-for-artist/:mbid`, () =>
      HttpResponse.json(faixas),
    ),
    http.post(`${base}/release-group`, () => HttpResponse.json(albuns)),
  )
}

/** As escutas de dois discos de estúdio: In Rainbows é o mais ouvido. */
const albunsPopulares = [
  { release_group_mbid: OK_COMPUTER, total_listen_count: 1781830 },
  {
    release_group_mbid: '6e335887-60ba-38f0-95af-fae7774336bf',
    total_listen_count: 1900000,
  },
]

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
  // Quem já usa o Spotify: o botão vai direto a ele (decisão 0086).
  localStorage.setItem('discoteca-ouvir', 'Spotify')
  cache = new Cache('teste-jornada-tela')
  banco = new BancoDoUsuario(
    `teste-jornada-tela-usuario-${crypto.randomUUID()}`,
  )
  registro = criarRegistro(banco, { persistir: undefined })
  responderEdicoes({ [OK_COMPUTER]: edicoesOkComputer })
  responderPopulares()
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
  localStorage.removeItem('discoteca-ouvir')
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(aba = '', conta?: ServicoDeConta) {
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
      conta={conta}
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

  it('Começar jornada mostra o disco da vez e o progresso no cabeçalho, e leva o foco ao alto', async () => {
    const usuario = abrir()
    await usuario.click(
      await screen.findByRole('button', { name: 'Começar jornada' }),
    )

    expect(await coluna()).toHaveTextContent('Disco 1 de 9 · 0 ouvidos')
    const visaoGeral = within(await painel('Visão geral'))
    // O foco chega no efeito, logo depois de o título aparecer.
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Radiohead' }),
      ).toHaveFocus(),
    )
    // O disco da vez está na faixa e marcado na grade, sem outro card (0053).
    expect(
      await visaoGeral.findByRole('link', {
        name: 'Pablo Honey, disco 1, 1993, próximo da jornada',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Quero conhecer este artista' }),
    ).not.toBeInTheDocument()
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

  it('a aba Jornada mostra as de outras pessoas com o artista, sem conta', async () => {
    const conta = contaFalsa(null)
    const disco = (n: number, artistaId = RADIOHEAD) => ({
      albumId: `d${n}`,
      titulo: `Disco ${n}`,
      artista: 'X',
      artistaId,
      ano: 2000 + n,
    })
    const publica = (n: number, artistaId?: string) => ({
      codigo: String(n).repeat(32),
      autor: 'Bia',
      jornada: {
        nome: `Jornada ${n}`,
        ordem: 'lancamento' as const,
        discos: [disco(1, artistaId), disco(2, 'outro')],
      },
    })
    conta.jornadas.publicas = [
      ...[1, 2, 3, 4, 5].map((n) => publica(n)),
      publica(6, 'outro'),
    ]
    const usuario = abrir('/jornada', conta.servico)
    const secao = within(
      await screen.findByRole('region', { name: 'Jornadas com Radiohead' }),
    )
    expect(secao.getAllByRole('link')).toHaveLength(4)
    expect(
      secao.getByRole('link', {
        name: 'Jornada 1 2 discos · Jornada de Bia Ordem de lançamento',
      }),
    ).toHaveAttribute('href', `/jornada?ver=jornada-1-${'1'.repeat(32)}`)
    await usuario.click(secao.getByRole('button', { name: 'Ver todas (5)' }))
    expect(secao.getAllByRole('link')).toHaveLength(5)
  })

  it('a aba Jornada, sem jornada, também oferece começar', async () => {
    abrir('/jornada')
    // O botão primeiro: o título de enquanto os discos carregam é outro elemento.
    expect(
      await screen.findByRole('button', { name: 'Começar jornada' }),
    ).toBeInTheDocument()
    expect(
      within(await painel('Jornada')).getByRole('heading', {
        level: 2,
        name: 'Comece a jornada',
      }),
    ).toBeInTheDocument()
  })
})

describe('os discos que já conhece (decisão 0051)', () => {
  const dialogo = () =>
    screen.findByRole('dialog', { name: 'Quais destes você já conhece?' })

  it('ao começar, marca de uma vez, com a nota opcional, e começa no que falta', async () => {
    const usuario = abrir('/jornada')
    await usuario.click(
      await screen.findByRole('button', { name: 'Já conheço alguns' }),
    )
    const dentro = within(await dialogo())
    expect(dentro.getAllByRole('checkbox')).toHaveLength(9)
    expect(
      dentro.getByRole('button', { name: 'Marcar e começar' }),
    ).toBeDisabled()
    await usuario.click(dentro.getByRole('checkbox', { name: /^Pablo Honey/ }))
    await usuario.click(dentro.getByRole('checkbox', { name: /^The Bends/ }))
    dentro.getByRole('slider', { name: 'Sua nota para The Bends' }).focus()
    await usuario.keyboard('{End}')
    await usuario.click(
      dentro.getByRole('button', { name: 'Marcar 2 discos e começar' }),
    )

    expect(await titulo('OK Computer')).toBeInTheDocument()
    expect(await coluna()).toHaveTextContent('Disco 3 de 9 · 2 ouvidos')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const escutas = await banco.escutas.toArray()
    expect(escutas.every((e) => e.data === undefined)).toBe(true)
    expect((await banco.biblioteca.get(THE_BENDS))?.nota).toBe(5)
  })

  it('com a jornada em curso, oferece só os não ouvidos; Desfazer volta tudo', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    const usuario = abrir('/jornada')
    await usuario.click(
      await screen.findByRole('button', { name: 'Já conheço alguns' }),
    )
    const dentro = within(await dialogo())
    expect(dentro.getAllByRole('checkbox')).toHaveLength(8)
    await usuario.click(dentro.getByRole('button', { name: 'Marcar todos' }))
    await usuario.click(dentro.getByRole('button', { name: 'Marcar 8 discos' }))
    expect(await titulo('Jornada completa')).toBeInTheDocument()

    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    expect(await titulo('The Bends')).toBeInTheDocument()
    expect(await banco.escutas.count()).toBe(1)
  })
})

describe('com jornada (histórias 19 e 28)', () => {
  it('a grade da Visão geral diz a situação, a nota e o próximo (decisão 0053)', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    abrir()
    const visaoGeral = within(await painel('Visão geral'))
    expect(
      await visaoGeral.findByRole('link', {
        name: 'Pablo Honey, disco 1, 1993, Ouvido',
      }),
    ).toBeInTheDocument()
    expect(
      await visaoGeral.findByRole('link', {
        name: 'The Bends, disco 2, 1995, próximo da jornada',
      }),
    ).toHaveTextContent('Próximo da jornada')
  })

  it('o progresso fica no cabeçalho em todas as abas, com os sulcos descritos', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    abrir('/discografia')
    const dentro = within(await coluna())
    expect(await coluna()).toHaveTextContent('Disco 2 de 9 · 1 ouvido')
    expect(
      dentro.getByRole('img', { name: 'Jornada: disco 2 de 9, 1 ouvido' }),
    ).toBeInTheDocument()
    expect(dentro.getByRole('link', { name: 'The Bends' })).toHaveAttribute(
      'href',
      `/album/${THE_BENDS}`,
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
      screen.getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )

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
      screen.getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )

    const completa = within(await painel('Jornada'))
    await waitFor(() =>
      expect(
        completa.getByRole('heading', { name: 'Jornada completa' }),
      ).toHaveFocus(),
    )
    expect(
      completa.getByText('Você ouviu os 9 discos do modo Essencial.'),
    ).toBeInTheDocument()
  })
})

describe('jornada completa (decisão 0021)', () => {
  it('pinta a faixa do artista de mostarda (decisão 0041)', async () => {
    await comecar()
    await ouvir(...DE_ESTUDIO.map((d) => d.id))
    abrir('/jornada')
    await titulo('Jornada completa')
    const faixa = document.querySelector(
      'section[aria-labelledby="artista-titulo"]',
    )
    expect(faixa).toHaveClass('faixa-completa')
    expect(faixa).not.toHaveClass('faixa')
  })

  it('em curso, a faixa continua cobalto', async () => {
    await comecar()
    abrir('/jornada')
    await titulo('Pablo Honey')
    expect(
      document.querySelector('section[aria-labelledby="artista-titulo"]'),
    ).toHaveClass('faixa')
  })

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
      await screen.findByRole('button', { name: 'Registrar escuta' }),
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
  /** O modo é uma linha; Trocar abre os três (decisão 0052). */
  async function abrirOsModos(usuario: ReturnType<typeof abrir>) {
    const modo = within(
      await screen.findByRole('region', { name: 'Modo da jornada' }),
    )
    expect(modo.getByText('Essencial, 9 discos')).toBeInTheDocument()
    expect(modo.queryByRole('radio')).not.toBeInTheDocument()
    await usuario.click(modo.getByRole('button', { name: 'Trocar o modo' }))
  }

  it('trocar de modo muda o total e mantém as escutas', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    const usuario = abrir('/jornada')
    await abrirOsModos(usuario)
    await usuario.click(await screen.findByRole('radio', { name: /^Completo/ }))
    await waitFor(async () =>
      expect(await coluna()).not.toHaveTextContent('de 9'),
    )
    expect(await coluna()).toHaveTextContent('1 ouvido')
  })

  it('o aviso da troca diz o novo total, e Desfazer volta ao modo de antes', async () => {
    await comecar()
    const usuario = abrir('/jornada')
    await abrirOsModos(usuario)
    await usuario.click(await screen.findByRole('radio', { name: /^Completo/ }))
    expect(
      await screen.findByText('Modo Completo: a jornada tem 56 discos.'),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(async () =>
      expect(await coluna()).toHaveTextContent('Disco 1 de 9'),
    )
    expect(screen.getByRole('radio', { name: /^Essencial/ })).toBeChecked()
  })

  it('parar tira o aviso da troca de modo, que já não valeria', async () => {
    await comecar()
    const usuario = abrir('/jornada')
    await abrirOsModos(usuario)
    await usuario.click(await screen.findByRole('radio', { name: /^Completo/ }))
    await screen.findByText(/^Modo Completo/)
    await usuario.click(screen.getByRole('button', { name: 'Parar jornada' }))
    await screen.findByText(/^Jornada de Radiohead parada/)
    expect(screen.queryByText(/^Modo Completo/)).not.toBeInTheDocument()
  })

  it('quem entrou para começar e já tinha a jornada pode pará-la (decisão 0070)', async () => {
    await comecar()
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    irPara(`/artista/${RADIOHEAD}/jornada`)
    guardarIntencao(ambienteDoModo('production'), {
      tipo: 'jornada',
      modo: 'completo',
    })
    const usuario = abrir('/jornada', contaFalsa(ANA).servico)
    const parar = await screen.findByRole('button', { name: 'Parar jornada' })
    // Recolhida: a sincronização terminou.
    await waitFor(() =>
      expect(localStorage.getItem('discoteca-prd-intencao')).toBeNull(),
    )
    await usuario.click(parar)
    await screen.findByRole('button', { name: 'Começar jornada' })
    await screen.findByText(/^Jornada de Radiohead parada/)
    expect(await banco.jornadas.count()).toBe(0)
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

describe('Primeiras impressões (histórias 30 a 32)', () => {
  const bloco = () =>
    screen.findByRole('region', { name: 'Primeiras impressões' })

  it('mostra as cinco faixas mais ouvidas e o álbum, com link para ele', async () => {
    responderPopulares(faixasPopulares, albunsPopulares)
    await comecar()
    abrir('/jornada')
    const dentro = within(await bloco())
    const faixas = dentro.getAllByRole('listitem')
    expect(faixas).toHaveLength(5)
    expect(faixas[0]).toHaveTextContent('Karma Police')
    expect(faixas[0]).toHaveTextContent('OK Computer')
    expect(
      dentro.getByRole('link', { name: 'In Rainbows 2007' }),
    ).toHaveAttribute('href', '/album/6e335887-60ba-38f0-95af-fae7774336bf')
    // Cada faixa leva ao disco dela.
    expect(
      await within(faixas[0]).findByRole('link', { name: 'OK Computer' }),
    ).toHaveAttribute('href', `/album/${OK_COMPUTER}`)
  })

  it('aparecem também antes de começar a jornada', async () => {
    responderPopulares(faixasPopulares, albunsPopulares)
    abrir('/jornada')
    expect(await bloco()).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Começar jornada' }),
    ).toBeInTheDocument()
  })

  it('depois do primeiro disco ouvido, somem: o estilo já foi provado', async () => {
    responderPopulares(faixasPopulares, albunsPopulares)
    await comecar()
    const usuario = abrir('/jornada')
    expect(await bloco()).toBeInTheDocument()

    await usuario.click(
      screen.getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    await within(await painel('Jornada')).findByRole('heading', {
      name: 'The Bends',
    })
    expect(
      screen.queryByRole('region', { name: 'Primeiras impressões' }),
    ).not.toBeInTheDocument()
  })

  it('só com faixas, mostra as faixas', async () => {
    responderPopulares(faixasPopulares)
    await comecar()
    abrir('/jornada')
    const dentro = within(await bloco())
    expect(dentro.getAllByRole('listitem')).toHaveLength(5)
    expect(dentro.queryByRole('img')).not.toBeInTheDocument()
  })

  it.each([
    ['sem dados', () => HttpResponse.json([])],
    ['com o ListenBrainz fora', () => HttpResponse.html('<html>Robô?</html>')],
  ])('%s, o bloco não aparece nem mostra erro', async (_, resposta) => {
    let respostas = 0
    servidor.use(
      http.all('https://api.listenbrainz.org/1/popularity/*', () => {
        respostas++
        return resposta()
      }),
    )
    await comecar()
    abrir('/jornada')
    await titulo('Pablo Honey')
    await waitFor(() => expect(respostas).toBeGreaterThanOrEqual(2))
    expect(
      screen.queryByRole('region', { name: 'Primeiras impressões' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText(/ListenBrainz/)).not.toBeInTheDocument()
  })
})

describe('linha do tempo na aba Jornada', () => {
  const linha = async () =>
    within(await screen.findByRole('region', { name: 'Linha do tempo' }))

  it('mostra os discos do modo em ordem, com o ano e o disco da vez marcado', async () => {
    await comecar()
    await ouvir(PABLO_HONEY)
    abrir('/jornada')
    const dentro = await linha()
    const itens = dentro.getAllByRole('listitem')
    expect(itens).toHaveLength(9)
    expect(itens[0]).toHaveTextContent(/Pablo Honey.*Ouvido.*1993/)
    expect(itens[8]).toHaveTextContent(/A Moon Shaped Pool.*2016/)
    const daVez = dentro.getByRole('link', { current: 'step' })
    expect(daVez).toHaveTextContent('The Bends')
    expect(daVez).toHaveAttribute('href', `/album/${THE_BENDS}`)
  })

  it('diz quantos anos há até o próximo disco', async () => {
    await comecar()
    abrir('/jornada')
    const itens = (await linha()).getAllByRole('listitem')
    // 2000 → 2001: anos seguidos, sem aviso; 2011 → 2016: cinco anos.
    expect(itens[3]).not.toHaveTextContent('anos')
    expect(itens[7]).toHaveTextContent('+5 anos')
  })

  it('marcar como ouvido passa a vez ao disco seguinte', async () => {
    await comecar()
    const usuario = abrir('/jornada')
    await titulo('Pablo Honey')
    await usuario.click(
      screen.getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    await titulo('The Bends')
    expect(
      (await linha()).getByRole('link', { current: 'step' }),
    ).toHaveTextContent('The Bends')
  })

  describe('quando a fileira não cabe na tela', () => {
    // O jsdom não mede nada: 2000px de discos numa janela sem largura.
    beforeEach(() => {
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(2000)
    })
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('pular vem antes das setas na ordem do Tab', async () => {
      await comecar()
      abrir('/jornada')
      const dentro = await linha()
      await dentro.findByRole('button', { name: 'Próximos discos' })
      // No começo da fileira, a seta para trás não aparece.
      expect(
        dentro
          .getAllByRole('button')
          .map((b) => b.getAttribute('aria-label') ?? b.textContent),
      ).toEqual([
        'Pular a linha do tempo',
        'Já conheço alguns',
        'Próximos discos',
      ])
    })

    it('a da jornada completa abre no fim, no último disco ouvido', async () => {
      const rolar = vi.spyOn(Element.prototype, 'scrollTo')
      await comecar()
      await ouvir(...DE_ESTUDIO.map((d) => d.id))
      abrir('/jornada')
      await linha()
      await waitFor(() =>
        expect(rolar).toHaveBeenCalledWith({ left: 2000, behavior: 'instant' }),
      )
    })
  })

  it('pelo teclado, dá para pular a lista', async () => {
    await comecar()
    const usuario = abrir('/jornada')
    await usuario.click(
      (await linha()).getByRole('button', { name: 'Pular a linha do tempo' }),
    )
    expect(screen.getByText('Fim da linha do tempo')).toHaveFocus()
  })
})

describe('Escutar no disco da vez (histórias 34 e 36)', () => {
  const linkNaColuna = async () =>
    within(await coluna()).findByRole('link', { name: /^Escutar no Spotify/ })

  it('na aba Jornada, o botão fica só no disco da vez, não no cabeçalho', async () => {
    await comecar()
    await ouvir(PABLO_HONEY, THE_BENDS)
    const usuario = abrir('/jornada')
    expect(
      await within(await painel('Jornada')).findByRole('link', {
        name: 'Escutar no Spotify: OK Computer',
      }),
    ).toBeInTheDocument()
    expect(
      within(await coluna()).queryByRole('link', { name: /Spotify/ }),
    ).not.toBeInTheDocument()

    await usuario.click(screen.getByRole('tab', { name: 'Discografia' }))
    expect(await linkNaColuna()).toBeInTheDocument()
  })

  it('o link do disco seguinte já vem pronto, pedido depois do atual', async () => {
    const pedidos: string[] = []
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release', ({ request }) => {
        pedidos.push(
          new URL(request.url).searchParams.get('release-group') ?? '',
        )
        return HttpResponse.json(edicoesOkComputer)
      }),
    )
    await comecar()
    const usuario = abrir('/jornada')
    await titulo('Pablo Honey')
    await waitFor(() => expect(pedidos).toEqual([PABLO_HONEY, THE_BENDS]))

    await usuario.click(
      screen.getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    await titulo('The Bends')
    // Sem passar por "Buscando o link".
    expect(
      screen.getByRole('link', { name: 'Escutar no Spotify: The Bends' }),
    ).toBeInTheDocument()
  })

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

  it('a edição preferida e o link colado valem no cabeçalho e na aba (decisão 0024)', async () => {
    // A edição especial de 2017 (OKNOTOK) e o link dela no MusicBrainz.
    const OKNOTOK = 'd7881c68-914a-4da3-8a7d-be89f0201307'
    const retrato = {
      albumId: OK_COMPUTER,
      titulo: 'OK Computer',
      artista: 'Radiohead',
      artistaId: RADIOHEAD,
      ano: 1997,
    }
    await comecar()
    await ouvir(PABLO_HONEY, THE_BENDS)
    await registro.preferirEdicao(retrato, OKNOTOK)
    const usuario = abrir()
    const link = { name: 'Escutar no Spotify: OK Computer' }
    const noCabecalho = async () =>
      within(await coluna()).findByRole('link', link)
    const daEspecial = 'https://open.spotify.com/album/0tzfI6NFJqcJkWb23R3lRZ'
    expect(await noCabecalho()).toHaveAttribute('href', daEspecial)

    const colado = 'https://open.spotify.com/album/CCCCCCCCCCCCCCCCCCCCCC'
    await registro.colarLink(
      { albumId: OK_COMPUTER, edicaoId: OKNOTOK, equivalentes: [] },
      colado,
    )
    await waitFor(async () =>
      expect(await noCabecalho()).toHaveAttribute('href', colado),
    )
    await usuario.click(screen.getByRole('tab', { name: 'Jornada' }))
    expect(
      await within(await painel('Jornada')).findByRole('link', link),
    ).toHaveAttribute('href', colado)
  })

  it('sem link no MusicBrainz, diz isso e não mostra botão nem busca', async () => {
    await comecar()
    abrir()
    expect(
      await within(await coluna()).findByText(
        'A Discoteca não tem um link para escutar este disco.',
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
      name: /^Buscar de novo onde escutar/,
    })
    responderEdicoes({ [PABLO_HONEY]: edicoesOkComputer })
    await usuario.click(tentar)
    expect(await linkNaColuna()).toBeInTheDocument()
  })
})
