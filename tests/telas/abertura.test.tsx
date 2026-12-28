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
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import artistaRadiohead from '../fixtures/musicbrainz/artista-radiohead.json'
import { paginasDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import { servidor } from '../msw/servidor'
import { irPara } from '../endereco'
import { contaFalsa } from './contaFalsa'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const MILTON = '1bfa27e3-0376-4206-a772-4586e25a64f5'
const GAL = 'fc63a914-272d-4b95-9221-61adcce6f793'

let banco: BancoDoUsuario
let cache: Cache

/** O celular com o app aberto pelo ícone, e sem animação. */
function simular({
  instalado = true,
  celular = true,
  semMovimento = true,
} = {}) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: consulta.includes('standalone')
      ? instalado
      : consulta.includes('width < 760px')
        ? celular
        : semMovimento && consulta.includes('reduced-motion'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

beforeEach(() => {
  simular()
  banco = new BancoDoUsuario(`teste-abertura-${crypto.randomUUID()}`)
  cache = new Cache(`teste-abertura-cache-${crypto.randomUUID()}`)
  servidor.use(
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceDeTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/artist/:mbid', ({ params }) =>
      HttpResponse.json({ ...artistaRadiohead, id: params.mbid }),
    ),
    // O Milton responde com os mesmos discos; a Gal, com uma falha.
    http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
      const { searchParams } = new URL(request.url)
      if (searchParams.get('artist') === GAL)
        return HttpResponse.json({}, { status: 400 })
      const offset = Number(searchParams.get('offset'))
      return HttpResponse.json(
        paginasDaRadiohead.find((p) => p['release-group-offset'] === offset),
      )
    }),
    http.all(/^https:/, () => HttpResponse.json({}, { status: 404 })),
  )
})
afterEach(async () => {
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(conta = contaFalsa(), rota = '/') {
  irPara(rota)
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0) },
    esperaBaseMs: 0,
  })
  const { unmount } = render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      conta={conta.servico}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: criarMusicBrainz(cliente),
        wikidata: criarWikidata(cliente),
        listenbrainz: criarListenBrainz(cliente),
        wikipedia: criarWikipedia(cliente),
        esperaDaRepeticaoMs: 0,
      }}
    />,
  )
  return { usuario: userEvent.setup(), unmount }
}

type Usuario = ReturnType<typeof userEvent.setup>

const naAbertura = () =>
  screen.findByRole('heading', { level: 1, name: 'Boas-vindas à Discoteca' })
const inicioDoApp = () =>
  screen.findByRole('heading', { level: 1, name: 'Comece a sua história' })

async function irAteAEscolha(usuario: Usuario) {
  await naAbertura()
  await usuario.click(screen.getByRole('button', { name: 'Tela 5 de 5' }))
}

/** Pelo código do e-mail, no diálogo que já está aberto. */
async function entrar(usuario: Usuario) {
  await usuario.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
  await usuario.click(screen.getByRole('button', { name: 'Receber o código' }))
  await usuario.type(await screen.findByLabelText('Código'), '123456')
  await usuario.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Entrar' }),
  )
}

const jornadasSalvas = async () =>
  (await banco.jornadas.toArray()).map((j) => j.nome).sort()
const boasVindasVistas = async () =>
  (await banco.configuracoes.get('boasVindas'))?.valor

describe('a abertura do app instalado (decisão 0105)', () => {
  it('aparece na primeira vez; Pular leva ao Início curto, e ela não volta', async () => {
    const { usuario, unmount } = abrir()
    await naAbertura()
    expect(
      screen.getByRole('heading', {
        name: 'Disco por disco, do primeiro ao último',
      }),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Pular' }))
    await waitFor(async () => expect(await inicioDoApp()).toHaveFocus())
    expect(
      screen.getByRole('navigation', { name: 'Principal' }),
    ).toBeInTheDocument()

    unmount()
    abrir()
    await inicioDoApp()
  })

  it('um toque passa a animação, e só então as telas respondem', async () => {
    simular({ semMovimento: false })
    const { usuario } = abrir()
    const titulo = await naAbertura()
    const passar = screen.getByRole('button', { name: 'Passar a animação' })
    expect(screen.getByText('Pular').closest('[inert]')).not.toBeNull()

    await usuario.click(passar)
    expect(passar).not.toBeInTheDocument()
    expect(titulo).toHaveFocus()
    expect(screen.getByText('Pular').closest('[inert]')).toBeNull()
  })

  it.each([
    ['no navegador', { instalado: false }],
    ['no computador', { celular: false }],
  ])('não aparece %s: vale a página inicial do site', async (_, onde) => {
    simular(onde)
    abrir()
    await screen.findByRole('heading', {
      level: 1,
      name: 'Disco por disco, do primeiro ao último',
    })
    expect(screen.queryByRole('button', { name: 'Pular' })).toBeNull()
  })

  it('não aparece por cima de um disco aberto por link', async () => {
    abrir(contaFalsa(), '/trilhas')
    await screen.findByRole('heading', { level: 1, name: 'Trilhas de gênero' })
    expect(screen.queryByRole('button', { name: 'Pular' })).toBeNull()
  })

  it('mostra a jornada de cada artista, separada, e entrar salva todas', async () => {
    const { usuario } = abrir()
    await irAteAEscolha(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Radiohead' }))
    await usuario.click(
      screen.getByRole('button', { name: 'Milton Nascimento' }),
    )
    await usuario.click(
      screen.getByRole('button', { name: 'Ver as 2 jornadas' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Suas jornadas' }),
    ).toHaveFocus()
    for (const nome of ['Radiohead', 'Milton Nascimento']) {
      const jornada = within(screen.getByRole('region', { name: nome }))
      expect(
        await jornada.findByText('9 discos, de 1993 a 2016'),
      ).toBeInTheDocument()
      const discos = jornada.getAllByRole('listitem')
      expect(discos[0]).toHaveTextContent('Pablo Honey1993')
      expect(discos.at(-1)).toHaveTextContent('A Moon Shaped Pool2016')
    }

    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar 2 jornadas' }),
    )
    expect(
      screen.getByRole('dialog', {
        name: 'Crie a conta para salvar as suas jornadas',
      }),
    ).toBeInTheDocument()
    await entrar(usuario)

    expect(await screen.findByText('2 jornadas salvas.')).toBeInTheDocument()
    expect(await jornadasSalvas()).toEqual(['Milton Nascimento', 'Radiohead'])
    expect(await banco.jornadasProprias.count()).toBe(0)
    // As páginas de depois do cadastro contariam a mesma coisa.
    expect(await boasVindasVistas()).toBe(true)
    expect(
      await screen.findByRole('navigation', { name: 'Principal' }),
    ).toBeInTheDocument()
  })

  it('a busca acha um artista, e ele entra nos escolhidos', async () => {
    const { usuario } = abrir()
    await irAteAEscolha(usuario)
    const campo = screen.getByRole('textbox', { name: 'Buscar um artista' })
    await usuario.type(campo, 'radioh')
    await usuario.click(
      await screen.findByRole('button', { name: /^Radiohead/ }),
    )
    expect(campo).toHaveValue('')
    const escolhidos = within(
      screen.getByRole('list', { name: 'Artistas escolhidos' }),
    )
    await usuario.click(
      escolhidos.getByRole('button', { name: 'Tirar Radiohead' }),
    )
    expect(
      screen.getByRole('button', { name: 'Escolha um artista' }),
    ).toBeDisabled()
  })

  it('o artista sem os discos fica de fora, e a tela diz', async () => {
    const { usuario } = abrir()
    await irAteAEscolha(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Radiohead' }))
    await usuario.click(screen.getByRole('button', { name: 'Gal Costa' }))
    await usuario.click(
      screen.getByRole('button', { name: 'Ver as 2 jornadas' }),
    )
    expect(
      await screen.findByText('Sem os discos, fica de fora: Gal Costa.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Salvar jornada' }))
    await entrar(usuario)
    expect(
      await screen.findByText('Jornada de Radiohead salva.'),
    ).toBeInTheDocument()
    expect(await jornadasSalvas()).toEqual(['Radiohead'])
  })

  it('criar a conta antes de escolher leva à escolha, que salva direto', async () => {
    const { usuario } = abrir()
    await naAbertura()
    await usuario.click(
      screen.getByRole('button', { name: 'Criar conta grátis' }),
    )
    await entrar(usuario)

    expect(
      await screen.findByRole('button', { name: 'Agora não' }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Radiohead' }))
    await usuario.click(screen.getByRole('button', { name: 'Ver a jornada' }))
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar jornada' }),
    )
    expect(
      await screen.findByText('Jornada de Radiohead salva.'),
    ).toBeInTheDocument()
    expect(await jornadasSalvas()).toEqual(['Radiohead'])
  })

  it('quem já tinha jornadas e entra vai direto ao Início', async () => {
    await criarRegistro(banco, { persistir: undefined }).comecarJornada({
      artistaId: MILTON,
      nome: 'Milton Nascimento',
      modo: 'essencial',
      discos: [],
    })
    const { usuario } = abrir()
    await naAbertura()
    await usuario.click(
      screen.getByRole('button', { name: 'Já tem conta? Entrar' }),
    )
    await entrar(usuario)
    expect(
      await screen.findByRole('navigation', { name: 'Principal' }),
    ).toBeInTheDocument()
    await waitFor(async () => expect(await boasVindasVistas()).toBe(true))
    expect(screen.queryByRole('button', { name: 'Agora não' })).toBeNull()
  })

  it('a volta do Google continua de onde parou: salva o que foi escolhido', async () => {
    const { usuario, unmount } = abrir()
    await irAteAEscolha(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Radiohead' }))
    await usuario.click(screen.getByRole('button', { name: 'Ver a jornada' }))
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar jornada' }),
    )
    // O Google sai do app: a página recarrega, já com a conta.
    unmount()
    abrir(contaFalsa({ id: 'conta-ana', email: 'ana@exemplo.com' }))
    expect(
      await screen.findByText('Jornada de Radiohead salva.'),
    ).toBeInTheDocument()
    expect(await jornadasSalvas()).toEqual(['Radiohead'])
    expect(await banco.jornadas.get(RADIOHEAD)).toMatchObject({
      modo: 'essencial',
    })
  })

  it('com a conta lenta, o app abre, e as jornadas se salvam em outra tela', async () => {
    const { usuario, unmount } = abrir()
    await irAteAEscolha(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Radiohead' }))
    await usuario.click(screen.getByRole('button', { name: 'Ver a jornada' }))
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar jornada' }),
    )
    unmount()
    // A pessoa já está nas trilhas quando a conta chega.
    abrir(contaFalsa({ id: 'conta-ana', email: 'ana@exemplo.com' }), '/trilhas')
    expect(
      await screen.findByText('Jornada de Radiohead salva.'),
    ).toBeInTheDocument()
    expect(await jornadasSalvas()).toEqual(['Radiohead'])
    expect(
      screen.getByRole('heading', { level: 1, name: 'Trilhas de gênero' }),
    ).toBeInTheDocument()
  })

  it('quem desiste do login no Google volta com os artistas escolhidos', async () => {
    const { usuario, unmount } = abrir()
    await irAteAEscolha(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Radiohead' }))
    unmount()
    abrir()
    await naAbertura()
    expect(
      screen.getByRole('button', { name: 'Ver a jornada' }),
    ).toBeInTheDocument()
  })
})
