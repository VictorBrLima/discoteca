// A navegação do celular (decisão 0093): a barra, o Buscar, o registro de
// escuta e a Biblioteca em abas.

import { act, render, screen, waitFor, within } from '@testing-library/react'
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
import { CELULAR } from '../../src/componentes/useCelular'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { trilhaPeloId } from '../../src/dados/trilhas/catalogo'
import { retratoDoDisco } from '../../src/dominio/registro'
import type { Nota } from '../../src/dados/banco'
import { discosEmOrdem } from '../../src/dominio/trilhas'
import { criarRoteador } from '../../src/rotas'
import { irPara, rotaAtual } from '../endereco'
import edicoesOkComputer from '../fixtures/musicbrainz/edicoes-ok-computer.json'
import discografiaRadiohead2 from '../fixtures/musicbrainz/discografia-radiohead-2.json'
import discografiaRadiohead from '../fixtures/musicbrainz/discografia-radiohead.json'
import buscaRadiohead from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import faixasOkComputer from '../fixtures/musicbrainz/faixas-ok-computer.json'
import okComputer from '../fixtures/musicbrainz/album-ok-computer.json'
import indiceTeste from '../fixtures/indice-de-teste.json'
import { servidor } from '../msw/servidor'
import { contaFalsa } from './contaFalsa'

const MPB = trilhaPeloId('mpb')!
const [PRIMEIRO] = discosEmOrdem(MPB)
const OK = 'b1392450-e666-3926-a536-22c65f834433'

/** O aparelho em pé; virá-lo passa dos 760px. */
let celular = true
const aoVirar = new Set<() => void>()
let cache: Cache
let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  celular = true
  aoVirar.clear()
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    get matches() {
      return consulta === CELULAR && celular
    },
    addEventListener: (_: string, avisar: () => void) => aoVirar.add(avisar),
    removeEventListener: (_: string, avisar: () => void) =>
      aoVirar.delete(avisar),
  }))
  cache = new Cache('teste-celular')
  banco = new BancoDoUsuario(`teste-celular-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  servidor.use(
    http.get(new URL('/paginas/:arquivo', location.href).href, () =>
      HttpResponse.json([]),
    ),
    http.get(new URL('/indice-de-teste.json', location.href).href, () =>
      HttpResponse.json(indiceTeste),
    ),
    http.get('https://musicbrainz.org/ws/2/*', () =>
      HttpResponse.json({ 'release-count': 0, releases: [], artists: [] }),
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
  vi.unstubAllGlobals()
  await cache.apagarTudo()
  await banco.delete()
})

function abrir(rota: string, conta?: ReturnType<typeof contaFalsa>) {
  irPara(rota)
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
      conta={conta?.servico}
      busca={{
        indice: criarIndice({
          cliente,
          cache,
          arquivo: 'indice-de-teste.json',
          base: '/',
        }),
        musicbrainz: criarMusicBrainz(cliente),
        listenbrainz: criarListenBrainz(cliente),
        wikidata: criarWikidata(cliente),
        wikipedia: criarWikipedia(cliente),
      }}
    />,
  )
  return userEvent.setup()
}
const barra = async () =>
  within(await screen.findByRole('navigation', { name: 'Principal' }))
const campo = () =>
  screen.findByRole('combobox', { name: 'Buscar artistas, álbuns e músicas' })

describe('a barra', () => {
  it('tem Início, Buscar, Registrar no centro, Diário e Biblioteca', async () => {
    abrir('/explorar')
    const nav = await screen.findByRole('navigation', { name: 'Principal' })
    expect([...nav.children].map((i) => i.getAttribute('aria-label'))).toEqual([
      'Início',
      'Buscar',
      'Registrar escuta',
      'Diário',
      'Biblioteca',
    ])
    expect(await campo()).toBeInTheDocument()
  })

  it('sem conta, escolher o disco em Registrar pede a conta', async () => {
    const usuario = abrir('/explorar', contaFalsa(null))
    await registro.comecarTrilha(MPB.id)
    await usuario.click(
      (await barra()).getByRole('button', { name: 'Registrar escuta' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: new RegExp(PRIMEIRO.titulo) }),
    )
    expect(
      await screen.findByText(/conta para registrar sua escuta/i),
    ).toBeInTheDocument()
  })
})

describe('Buscar', () => {
  it('a lupa abre a página e, tocada de novo, o campo; o X o fecha', async () => {
    const usuario = abrir('/diario')
    await usuario.click((await barra()).getByRole('link', { name: 'Buscar' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Buscar' }),
    ).toBeInTheDocument()
    expect(rotaAtual()).toBe('/explorar')
    expect(await campo()).not.toHaveFocus()

    await usuario.click((await barra()).getByRole('link', { name: 'Buscar' }))
    expect(await campo()).toHaveFocus()
    await usuario.click(screen.getByRole('button', { name: 'Fechar a busca' }))
    expect(screen.queryByRole('button', { name: 'Fechar a busca' })).toBeNull()
    expect(await campo()).not.toHaveFocus()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    // Nada fica preso atrás da busca fechada.
    expect(document.querySelector('[inert]')).toBeNull()
  })

  it('aberta sem texto, mostra o que a pessoa abriu antes', async () => {
    await registro.guardarBuscaAberta('album', PRIMEIRO.albumId, {
      nome: PRIMEIRO.titulo,
      meta: '1959 • João Gilberto',
    })
    const usuario = abrir('/explorar')
    await usuario.click(await campo())
    await usuario.click(
      within(
        await screen.findByRole('listbox', { name: 'Buscas recentes' }),
      ).getByRole('option', { name: new RegExp(PRIMEIRO.titulo) }),
    )
    await waitFor(() => expect(rotaAtual()).toBe(`/album/${PRIMEIRO.albumId}`))
  })

  it('na primeira busca, sugere artistas; aberto um, ele vira busca recente', async () => {
    const usuario = abrir('/explorar')
    await usuario.click(await campo())
    const sugestoes = within(
      await screen.findByRole('listbox', { name: 'Sugestões' }),
    )
    expect(sugestoes.getAllByRole('option')).toHaveLength(6)
    // A frase da conta é só para quem está sem ela.
    expect(screen.queryByText(/A conta só é pedida/)).toBeNull()
    await usuario.click(
      sugestoes.getByRole('option', { name: /^Milton Nascimento/ }),
    )
    await waitFor(() => expect(rotaAtual()).toMatch(/^\/artista\/1bfa27e3/))

    await usuario.click((await barra()).getByRole('link', { name: 'Buscar' }))
    await usuario.click(await campo())
    const recentes = within(
      await screen.findByRole('listbox', { name: 'Buscas recentes' }),
    )
    expect(recentes.getAllByRole('option')).toHaveLength(1)
    expect(screen.queryByRole('listbox', { name: 'Sugestões' })).toBeNull()
  })

  it('"Buscar um artista" chega com o campo aberto', async () => {
    const usuario = abrir('/biblioteca')
    await usuario.click(
      await screen.findByRole('button', { name: 'Buscar um artista' }),
    )
    await waitFor(async () => expect(await campo()).toHaveFocus())
    expect(rotaAtual()).toBe('/explorar')
  })

  it('mostra só as trilhas que a pessoa não começou', async () => {
    abrir('/explorar')
    const trilha = () => screen.queryByRole('link', { name: /^MPB/ })
    await waitFor(() => expect(trilha()).toBeInTheDocument())
    await registro.comecarTrilha(MPB.id)
    await waitFor(() => expect(trilha()).toBeNull())
  })
})

describe('Registrar escuta', () => {
  const tocarEmRegistrar = async (usuario: ReturnType<typeof abrir>) =>
    usuario.click(
      (await barra()).getByRole('button', { name: 'Registrar escuta' }),
    )
  const dialogo = () => screen.findByRole('dialog', { name: /^Registrar/ })

  it('sugere o próximo da trilha e registra num toque', async () => {
    await registro.comecarTrilha(MPB.id)
    const usuario = abrir('/diario')
    await tocarEmRegistrar(usuario)
    await usuario.click(
      await within(await dialogo()).findByRole('button', {
        name: new RegExp(`${PRIMEIRO.titulo}.*Trilha · MPB`),
      }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Salvar escuta' }),
    )
    await waitFor(async () =>
      expect(await banco.escutas.toArray()).toEqual([
        expect.objectContaining({ albumId: PRIMEIRO.albumId }),
      ]),
    )
  })

  it('Trocar disco volta à escolha e leva a resenha para o outro disco', async () => {
    await registro.comecarTrilha(MPB.id)
    const usuario = abrir('/diario')
    await tocarEmRegistrar(usuario)
    const sugestao = () =>
      screen.findByRole('button', { name: new RegExp(PRIMEIRO.titulo) })
    await usuario.click(await sugestao())
    await usuario.type(
      await screen.findByRole('textbox', { name: /Resenha/ }),
      'Boa estreia.',
    )
    await usuario.click(screen.getByRole('button', { name: 'Trocar disco' }))
    await usuario.click(await sugestao())
    expect(await screen.findByRole('textbox', { name: /Resenha/ })).toHaveValue(
      'Boa estreia.',
    )
  })

  it('desistir de trocar volta ao disco, com tudo o que estava escrito', async () => {
    await registro.comecarTrilha(MPB.id)
    const usuario = abrir('/diario')
    await tocarEmRegistrar(usuario)
    await usuario.click(
      await screen.findByRole('button', { name: new RegExp(PRIMEIRO.titulo) }),
    )
    await usuario.click(
      await screen.findByRole('checkbox', { name: /não sei o dia/ }),
    )
    screen.getByRole('slider').focus()
    await usuario.keyboard('{ArrowRight}{ArrowRight}')
    const nota = screen.getByRole('slider').getAttribute('aria-valuenow')
    await usuario.type(
      screen.getByRole('textbox', { name: /Resenha/ }),
      'Boa estreia.',
    )
    // Duas vezes: o que veio de uma troca também vai na seguinte.
    for (let vez = 0; vez < 2; vez++) {
      await usuario.click(screen.getByRole('button', { name: 'Trocar disco' }))
      await screen.findByRole('searchbox', { name: 'Qual disco você ouviu?' })
      await usuario.click(screen.getByRole('button', { name: 'Fechar' }))
      expect(
        await screen.findByRole('textbox', { name: /Resenha/ }),
      ).toHaveValue('Boa estreia.')
      expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', nota)
      expect(
        screen.getByRole('checkbox', { name: /não sei o dia/ }),
      ).toBeChecked()
    }
  })

  describe('com o nome de um artista (decisão 0111)', () => {
    const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
    const DE_ESTUDIO = [
      'Pablo Honey',
      'The Bends',
      'OK Computer',
      'Kid A',
      'Amnesiac',
      'Hail to the Thief',
      'In Rainbows',
      'The King of Limbs',
      'A Moon Shaped Pool',
    ]
    /** A discografia responde; a busca por disco não acha nada. */
    const comDiscografia = (falhar = () => false) =>
      servidor.use(
        http.get(
          'https://musicbrainz.org/ws/2/release-group',
          ({ request }) => {
            const { searchParams } = new URL(request.url)
            if (searchParams.has('query'))
              return HttpResponse.json({ count: 0, 'release-groups': [] })
            if (falhar()) return new HttpResponse(null, { status: 404 })
            return HttpResponse.json(
              searchParams.get('offset') === '100'
                ? discografiaRadiohead2
                : discografiaRadiohead,
            )
          },
        ),
      )
    const escrever = async (texto: string) => {
      const usuario = abrir('/diario')
      await tocarEmRegistrar(usuario)
      await usuario.type(
        await screen.findByRole('searchbox', {
          name: 'Qual disco você ouviu?',
        }),
        texto,
      )
      return usuario
    }
    const titulos = () =>
      within(screen.getByRole('dialog'))
        .queryAllByRole('listitem')
        .map((linha) => linha.querySelector('.font-semibold')?.textContent)

    it('mostra os discos de estúdio dele, na ordem de lançamento', async () => {
      comDiscografia()
      await escrever('radiohead')
      await waitFor(() => expect(titulos()).toEqual(DE_ESTUDIO))
    })

    it('o começo do nome já traz os que a Discoteca conhece', async () => {
      await escrever('radioh')
      await waitFor(() => expect(titulos()).toContain('OK Computer'))
    })

    it('acha também quem só existe fora da Discoteca', async () => {
      const deFora = 'a0000000-0000-4000-8000-000000000001'
      comDiscografia()
      servidor.use(
        http.get('https://musicbrainz.org/ws/2/artist', () =>
          HttpResponse.json({
            artists: [
              {
                ...buscaRadiohead.artists[0],
                id: deFora,
                name: 'Radiohea',
              },
            ],
          }),
        ),
      )
      // Um conhecido de nome parecido não impede a procura.
      await escrever('radiohea')
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: /Pablo Honey.*Radiohea$/ }),
        ).toBeInTheDocument(),
      )
      expect(titulos()).toEqual(DE_ESTUDIO)
    })

    it('se a busca dos discos falha, avisa mesmo com os do artista na lista', async () => {
      comDiscografia()
      servidor.use(
        http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) =>
          new URL(request.url).searchParams.has('query')
            ? new HttpResponse(null, { status: 404 })
            : undefined,
        ),
      )
      await escrever('radiohead')
      expect(
        await screen.findByRole(
          'button',
          { name: 'Tentar de novo' },
          { timeout: 5000 },
        ),
      ).toBeInTheDocument()
      expect(titulos()).toEqual(DE_ESTUDIO)
    })

    it('sem a discografia, ficam os conhecidos, e dá para tentar de novo', async () => {
      let falhar = true
      comDiscografia(() => falhar)
      const usuario = await escrever('radiohead')
      const tentar = await screen.findByRole(
        'button',
        { name: 'Tentar de novo' },
        { timeout: 5000 },
      )
      expect(screen.getByRole('dialog')).toHaveTextContent(
        'A Discoteca não conseguiu trazer todos os discos de Radiohead.',
      )
      expect(titulos()).toContain('OK Computer')
      falhar = false
      await usuario.click(tentar)
      await waitFor(() => expect(titulos()).toEqual(DE_ESTUDIO))
    })

    it('o disco escolhido abre o registro dele', async () => {
      comDiscografia()
      servidor.use(
        http.get(`https://musicbrainz.org/ws/2/release-group/${OK}`, () =>
          HttpResponse.json(okComputer),
        ),
        http.get(`https://musicbrainz.org/ws/2/artist/${RADIOHEAD}`, () =>
          HttpResponse.json(buscaRadiohead.artists[0]),
        ),
      )
      const usuario = await escrever('radiohead')
      await waitFor(() => expect(titulos()).toEqual(DE_ESTUDIO))
      await usuario.click(screen.getByRole('button', { name: /^OK Computer/ }))
      await usuario.click(
        await screen.findByRole('button', { name: 'Salvar escuta' }),
      )
      await waitFor(async () =>
        expect(await banco.escutas.toArray()).toEqual([
          expect.objectContaining({ albumId: OK }),
        ]),
      )
    })
  })

  it('na página de um disco, já abre nele', async () => {
    servidor.use(
      http.get(`https://musicbrainz.org/ws/2/release-group/${OK}`, () =>
        HttpResponse.json(okComputer),
      ),
    )
    const usuario = abrir(`/album/${OK}`)
    await screen.findByRole('tab', { name: 'Sua escuta' })
    await tocarEmRegistrar(usuario)
    expect(await dialogo()).toHaveTextContent('OK Computer')
    expect(
      screen.queryByRole('textbox', { name: 'Qual disco você ouviu?' }),
    ).toBeNull()
  })
})

describe('as faixas do disco (decisão 0097)', () => {
  const abrirAsFaixas = (conta?: ReturnType<typeof contaFalsa>) => {
    servidor.use(
      http.get(`https://musicbrainz.org/ws/2/release-group/${OK}`, () =>
        HttpResponse.json(okComputer),
      ),
      http.get('https://musicbrainz.org/ws/2/release', () =>
        HttpResponse.json(edicoesOkComputer),
      ),
      http.get('https://musicbrainz.org/ws/2/release/:id', () =>
        HttpResponse.json(faixasOkComputer),
      ),
    )
    return abrir(`/album/${OK}`, conta)
  }
  const linhaDe = async (faixa: string) =>
    within((await screen.findByText(faixa)).closest('li')!)
  const abrirOMenu = async (
    usuario: ReturnType<typeof abrir>,
    faixa: string,
  ) => {
    await usuario.click(
      (await linhaDe(faixa)).getByRole('button', {
        name: `Mais opções de ${faixa}`,
      }),
    )
    return within(
      await screen.findByRole('dialog', { name: `Opções de ${faixa}` }),
    )
  }

  it('à vista, só o ♥ e o menu, que anota; a nota fica na linha', async () => {
    const usuario = abrirAsFaixas()
    const linha = await linhaDe('Airbag')
    expect(linha.getAllByRole('button')).toHaveLength(2)

    const menu = await abrirOMenu(usuario, 'Airbag')
    await usuario.click(
      menu.getByRole('button', { name: 'Nota e anotação: vazias' }),
    )
    const janela = within(await screen.findByRole('dialog', { name: 'Airbag' }))
    janela.getByRole('slider').focus()
    await usuario.keyboard('{End}')
    await usuario.click(janela.getByRole('button', { name: 'Salvar' }))
    expect(await linha.findByText('Sua nota:')).toBeInTheDocument()
    expect(await banco.anotacoes.toArray()).toMatchObject([{ nota: 5 }])
  })

  it('o menu leva às listas, e o Esc o fecha com o foco no botão', async () => {
    await registro.criarLista('Calmas')
    const usuario = abrirAsFaixas()
    const linha = await linhaDe('Airbag')
    const menu = await abrirOMenu(usuario, 'Airbag')
    await usuario.click(menu.getByRole('button', { name: 'Pôr numa lista' }))
    const calmas = within(
      await screen.findByRole('dialog', { name: 'Listas de Airbag' }),
    ).getByRole('checkbox', { name: 'Calmas' })
    expect(calmas).toHaveFocus()
    await usuario.click(calmas)
    expect(await linha.findByText('Numa lista')).toBeInTheDocument()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      linha.getByRole('button', { name: 'Mais opções de Airbag' }),
    ).toHaveFocus()
  })

  it('virar o aparelho não perde a anotação em andamento', async () => {
    const usuario = abrirAsFaixas()
    const menu = await abrirOMenu(usuario, 'Airbag')
    await usuario.click(menu.getByRole('button', { name: /^Nota e anotação/ }))
    await usuario.type(screen.getByLabelText('Anotação'), 'Quase')
    act(() => {
      celular = false
      aoVirar.forEach((avisar) => avisar())
    })
    expect(
      await screen.findByRole('button', {
        name: 'Mais opções de Airbag',
        hidden: true,
      }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Anotação')).toHaveValue('Quase')
  })

  it('sem conta, as duas opções a pedem', async () => {
    const usuario = abrirAsFaixas(contaFalsa(null))
    for (const [opcao, pedido] of [
      [/^Nota e anotação/, /anotar suas faixas/],
      ['Pôr numa lista', /montar suas listas/],
    ] as const) {
      const menu = await abrirOMenu(usuario, 'Airbag')
      await usuario.click(menu.getByRole('button', { name: opcao }))
      expect(await screen.findByText(pedido)).toBeInTheDocument()
      await usuario.keyboard('{Escape}')
    }
  })
})

describe('a Biblioteca em abas', () => {
  it('cada aba tem o endereço que já existia, e trocar não tira o foco', async () => {
    const usuario = abrir('/biblioteca')
    const aba = (name: string) => screen.findByRole('tab', { name })
    expect(await aba('Discos')).toHaveAttribute('aria-selected', 'true')
    for (const [nome, rota] of [
      ['Músicas', '/minhas-musicas'],
      ['Listas', '/listas'],
      ['Trilhas', '/biblioteca/trilhas'],
    ]) {
      await usuario.click(await aba(nome))
      await waitFor(() => expect(rotaAtual()).toBe(rota))
      await waitFor(async () => expect(await aba(nome)).toHaveFocus())
      expect(await aba(nome)).toHaveAttribute('aria-selected', 'true')
    }
    expect(
      (await barra()).getByRole('link', { name: 'Biblioteca' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('destaca as duas trilhas mexidas por último e lista todas à parte', async () => {
    for (const id of ['samba', 'mpb', 'rock-alternativo']) {
      await registro.comecarTrilha(id)
      await new Promise((r) => setTimeout(r, 5))
    }
    const usuario = abrir('/biblioteca/trilhas')
    const suas = await screen.findByRole('region', { name: 'Suas trilhas' })
    expect(
      within(suas)
        .getAllByRole('listitem')
        .map((li) => within(li).getByRole('link').getAttribute('href')),
    ).toEqual(['/trilhas/rock-alternativo', '/trilhas/mpb'])
    await usuario.click(
      within(suas).getByRole('link', { name: 'Ver todas (3)' }),
    )
    await screen.findByRole('heading', { level: 1, name: 'Suas trilhas' })
    await waitFor(() =>
      expect(
        within(screen.getByRole('main')).getAllByRole('listitem'),
      ).toHaveLength(3),
    )
  })
})

describe('as telas (decisão 0095)', () => {
  const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
  const DISCOS = [
    { id: 'aa1', titulo: 'Pablo Honey', data: '1993-02-22' },
    { id: 'aa2', titulo: 'The Bends', data: '1995-03-13' },
    { id: OK, titulo: 'OK Computer', data: '1997-05-21' },
    { id: 'aa4', titulo: 'Kid A', data: '2000-10-02' },
  ].map((d) => ({ ...d, tipo: 'estudio' as const }))
  const comecar = (artistaId: string, nome: string, discos = DISCOS) =>
    registro.comecarJornada({ artistaId, nome, modo: 'essencial', discos })
  const ouvir = (i: number, nota?: Nota) =>
    registro.registrarEscuta(
      retratoDoDisco(DISCOS[i], 'Radiohead', RADIOHEAD),
      { data: '2026-01-01', nota },
    )
  const link = (nome: string | RegExp) =>
    screen.findByRole('link', { name: nome })

  it('o Início abre no disco da vez, e as outras jornadas vêm em linhas', async () => {
    for (let i = 0; i < 6; i++)
      await comecar(`artista-${i}`, `Artista ${i}`, [
        { ...DISCOS[0], id: `disco-${i}`, titulo: `Disco do ${i}` },
      ])
    await new Promise((r) => setTimeout(r, 5))
    await comecar(RADIOHEAD, 'Radiohead')
    const usuario = abrir('/')
    expect(await link('Radiohead')).toHaveAttribute(
      'href',
      expect.stringContaining(`/artista/${RADIOHEAD}`),
    )
    expect(
      screen.getByRole('heading', { level: 2, name: 'Pablo Honey' }),
    ).toBeInTheDocument()
    const outras = within(
      screen.getByRole('region', { name: 'Suas outras jornadas' }),
    )
    expect(outras.getAllByRole('link')).toHaveLength(4)
    await usuario.click(outras.getByRole('button', { name: 'Ver todas (6)' }))
    expect(outras.getAllByRole('link')).toHaveLength(6)
    expect(
      outras.getByRole('heading', { name: 'Suas outras jornadas' }),
    ).toHaveFocus()
  })

  it('a jornada põe o disco da vez entre o anterior, com a nota, e o próximo', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    await ouvir(0, 3.5)
    await ouvir(1, 4.5)
    abrir(`/artista/${RADIOHEAD}/jornada`)
    const vez = within(
      await screen.findByRole('region', { name: 'OK Computer' }),
    )
    expect(
      await vez.findByRole('link', {
        name: 'Disco anterior: The Bends, sua nota 4,5',
      }),
    ).toHaveAttribute('href', expect.stringContaining('/album/aa2'))
    expect(
      vez.getByRole('link', { name: 'Disco próximo: Kid A' }),
    ).toBeInTheDocument()
    expect(
      vez.getByRole('button', { name: 'Registrar escuta' }),
    ).toBeInTheDocument()
  })

  it('o primeiro disco da jornada só tem o vizinho seguinte', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    abrir(`/artista/${RADIOHEAD}/jornada`)
    expect(await link('Disco próximo: The Bends')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Disco anterior/ })).toBeNull()
  })

  it('a média do artista é um botão que abre as três barras', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    await ouvir(0, 4)
    const usuario = abrir(`/artista/${RADIOHEAD}`)
    const media = await screen.findByRole('button', { name: 'Sua média 4,0' })
    expect(media).toHaveAttribute('aria-expanded', 'false')
    const barras = { name: 'Sua média, a da crítica e a do público' }
    expect(screen.queryByRole('list', barras)).toBeNull()
    await usuario.click(media)
    expect(screen.getByRole('list', barras)).toBeInTheDocument()
  })

  it('fora da Visão geral, a faixa do artista fica curta', async () => {
    await comecar(RADIOHEAD, 'Radiohead')
    const usuario = abrir(`/artista/${RADIOHEAD}`)
    expect(
      await screen.findByRole('complementary', { name: 'Sua jornada' }),
    ).toBeInTheDocument()
    const aba = screen.getByRole('tab', { name: 'Jornada' })
    await usuario.click(aba)
    expect(screen.queryByRole('button', { name: 'Seguir' })).toBeNull()
    expect(aba).toHaveFocus()
  })

  it('a trilha começada mostra o progresso no lugar do resumo', async () => {
    const usuario = abrir(`/trilhas/${MPB.id}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Começar a trilha' }),
    )
    expect(
      await screen.findByText(`0 de ${MPB.discos.length} ouvidos`),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Começar a trilha' }),
    ).toBeNull()
  })
})
