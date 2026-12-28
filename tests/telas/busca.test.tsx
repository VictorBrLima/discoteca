import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, type JsonBodyType } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { Cache } from '../../src/api/cache'
import { criarCliente } from '../../src/api/cliente'
import { Fila } from '../../src/api/fila'
import { criarIndice } from '../../src/api/indice'
import indiceAtual from '../../src/api/indice-atual.json'
import { criarListenBrainz } from '../../src/api/listenbrainz'
import { criarMusicBrainz } from '../../src/api/musicbrainz'
import { criarWikidata } from '../../src/api/wikidata'
import { criarWikipedia } from '../../src/api/wikipedia'
import type { FontesDaBusca } from '../../src/componentes/busca/fontes'
import type { ListaPublica } from '../../src/conta/comunidade'
import type { JornadaPublica } from '../../src/conta/jornadas'
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import buscaAlbuns from '../fixtures/musicbrainz/busca-album-ok-computer.json'
import buscaArtistas from '../fixtures/musicbrainz/busca-artista-radiohead.json'
import buscaMusicas from '../fixtures/musicbrainz/busca-musica-karma-police-recorte.json'
import buscaAlbumNoNaOrelha from '../fixtures/musicbrainz/busca-album-no-na-orelha.json'
import buscaArtistaNoNaOrelha from '../fixtures/musicbrainz/busca-artista-no-na-orelha.json'
import edicoesNoNaOrelha from '../fixtures/musicbrainz/edicoes-no-na-orelha.json'
import faixasNoNaOrelha from '../fixtures/musicbrainz/faixas-no-na-orelha.json'
import fotosGravadas from '../fixtures/wikidata/fotos-dos-artistas.json'
import { servidor } from '../msw/servidor'
// Itens copiados do índice publicado em 16 dez 2026 (Radiohead, Beyoncé,
// Nirvana, MØ, OK Computer, ÷, × e outros), com os dados reais dos artistas.
import indiceDeTeste from '../fixtures/indice-de-teste.json'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ANA, contaFalsa } from './contaFalsa'
import { paginasDaRadiohead } from '../fixtures/musicbrainz/discografia-radiohead-completa'
import populares from '../fixtures/listenbrainz/faixas-populares-radiohead-30-primeiras.json'
import { irPara, rotaAtual } from '../endereco'

const RADIOHEAD = 'a74b1b7f-71a5-4011-9441-d0b5e4122711'
const NIRVANA = '5b11f4ce-a62d-471e-81fc-a69a8278c7da'
const OK_COMPUTER = 'b1392450-e666-3926-a536-22c65f834433'
const DIVIDE = 'e05f9927-e24b-41c5-928d-d0e008a12444'

const ARQUIVO = 'indice-de-teste.json'

/** Os índices de public/, pelo Vite; o publicado é o de indice-atual.json. */
const publicados = import.meta.glob<JsonBodyType>(
  '../../public/indice-busca-*.json',
  { eager: true, import: 'default' },
)
const endereco = (caminho: string) => new URL(caminho, location.href).href

let cache: Cache
/** Um banco do usuário por teste: os itens do usuário vêm dele. */
let banco: BancoDoUsuario
/** As consultas que chegaram ao MusicBrainz: o caminho e o texto. */
let consultasAoMB: Array<{ caminho: string; query: string | null }>
let pedidosDoIndice: number

beforeEach(() => {
  // Um por teste: o índice que ainda baixava no anterior seria gravado neste.
  cache = new Cache(`teste-busca-${crypto.randomUUID()}`)
  banco = new BancoDoUsuario(`teste-busca-usuario-${crypto.randomUUID()}`)
  consultasAoMB = []
  pedidosDoIndice = 0
  servirIndice(indiceDeTeste)
  servirMB('artist', buscaArtistas)
  servirMB('release-group', buscaAlbuns)
  servirFotos(() => HttpResponse.json(semFotos))
})
afterEach(async () => {
  await cache.apagarTudo()
  await banco.delete()
})

function servirIndice(corpo: JsonBodyType, arquivo = ARQUIVO) {
  servidor.use(
    http.get(endereco(`/${arquivo}`), () => {
      pedidosDoIndice++
      return HttpResponse.json(corpo)
    }),
  )
}

/** Responde à busca do MusicBrainz e anota cada consulta que chega. */
function servirMB(caminho: string, corpo: JsonBodyType | (() => Response)) {
  servidor.use(
    http.get(`https://musicbrainz.org/ws/2/${caminho}`, ({ request }) => {
      consultasAoMB.push({
        caminho,
        query: new URL(request.url).searchParams.get('query'),
      })
      return typeof corpo === 'function' ? corpo() : HttpResponse.json(corpo)
    }),
  )
}

/** O SPARQL do Wikidata: as fotos dos artistas que só vieram do MusicBrainz. */
let consultasDeFotos: string[] = []
const semFotos = { head: { vars: ['mbid', 'foto'] }, results: { bindings: [] } }
function servirFotos(resposta: () => Response) {
  consultasDeFotos = []
  servidor.use(
    http.get('https://query.wikidata.org/sparql', ({ request }) => {
      consultasDeFotos.push(new URL(request.url).searchParams.get('query')!)
      return resposta()
    }),
  )
}

/** O app no Início, com as fontes da busca de teste (fila sem espera). */
function abrirApp({
  arquivo = ARQUIVO,
  avisoDeDemoraMs,
  catalogo,
  rota = '/',
  conta,
  filaMs = 0,
}: {
  arquivo?: string
  avisoDeDemoraMs?: number
  catalogo?: FontesDaBusca['catalogo']
  rota?: string
  conta?: ServicoDeConta
  /** O intervalo entre os pedidos ao MusicBrainz. */
  filaMs?: number
} = {}) {
  irPara(rota)
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(filaMs), ListenBrainz: new Fila(0) },
    esperaBaseMs: 0,
  })
  const busca: FontesDaBusca = {
    indice: criarIndice({ cliente, cache, arquivo, base: '/' }),
    musicbrainz: criarMusicBrainz(cliente),
    wikidata: criarWikidata(cliente),
    wikipedia: criarWikipedia(cliente),
    listenbrainz: criarListenBrainz(cliente),
    avisoDeDemoraMs,
    esperaDaRepeticaoMs: 0,
    catalogo,
  }
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      busca={busca}
      banco={banco}
      conta={conta}
    />,
  )
  return {
    usuario: userEvent.setup(),
    // Lido na hora: a página de resultados chega um instante depois.
    get campo() {
      return screen.getByRole('combobox', {
        name: 'Buscar artistas, álbuns e músicas',
      })
    },
  }
}

/** Os nomes das linhas de resultado, na ordem da tela. */
function nomesNaLista(): string[] {
  return screen.getAllByRole('option').map((opcao) => opcao.dataset.nome ?? '')
}

/** A página de resultados, no filtro de um tipo (decisão 0103). */
function abrirFiltro(
  tipo: 'artistas' | 'discos' | 'musicas',
  texto: string,
  opcoes: Parameters<typeof abrirApp>[0] = {},
) {
  const rota = `/buscar?${new URLSearchParams({ q: texto, tipo })}`
  return abrirApp({ ...opcoes, rota }).usuario
}

const naPagina = () => screen.findByRole('main')
const achado = async (nome: string | RegExp) =>
  within(await naPagina()).findByRole('link', { name: nome })

/** Os achados da página, na ordem da tela. */
const nomesNaPagina = () =>
  [...document.querySelectorAll<HTMLElement>('main [data-nome]')].map(
    (link) => link.dataset.nome,
  )

/** Espera todas as respostas da página. */
const esperarAPagina = () => screen.findByText('Resultados prontos.')

/** Com um artista daqui na lista, os de fora só vêm a pedido (0098). */
const pedirOutros = async (usuario: ReturnType<typeof userEvent.setup>) =>
  usuario.click(
    await screen.findByRole('button', { name: 'Procurar outros artistas' }),
  )

describe('busca (F1-5)', () => {
  it('um só campo de busca, no topo do Início (1)', async () => {
    abrirApp()
    expect(
      screen.getAllByRole('combobox', {
        name: 'Buscar artistas, álbuns e músicas',
      }),
    ).toHaveLength(1)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
  })

  it('os nomes guardados no servidor aparecem sem esperar o MusicBrainz (0077)', async () => {
    servirMB('artist', () => new Response(null, { status: 503 }))
    const { usuario, campo } = abrirApp({
      catalogo: {
        buscar: async (tipo, texto) =>
          tipo === 'artista' && texto === 'nacao zu'
            ? [
                {
                  id: 'nacao-zumbi',
                  nome: 'Nação Zumbi',
                  artista: null,
                  ano: null,
                  pais: 'BR',
                  tipo_do_artista: 'Group',
                  desambiguacao: null,
                },
              ]
            : [],
      },
    })
    await usuario.type(campo, 'Nação Zu')
    expect(
      await screen.findByRole('option', {
        name: 'Nação Zumbi, Artista • Brasil • Banda',
      }),
    ).toBeInTheDocument()
  })

  it('resultados desde a primeira letra, sem aviso de mínimo de letras (2)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'r')

    expect(
      await screen.findByRole('option', { name: /Radiohead/ }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/mínimo|pelo menos/i)).not.toBeInTheDocument()
  })

  it('com o índice publicado, o resultado local aparece em até 100 ms após a tecla (2)', async () => {
    const publicado = publicados[`../../public/${indiceAtual.arquivo}`]
    servirIndice(publicado, indiceAtual.arquivo)
    const { usuario, campo } = abrirApp({ arquivo: indiceAtual.arquivo })

    // O índice é baixado ao entrar no campo, antes da primeira tecla.
    await usuario.click(campo)
    await waitFor(() => expect(pedidosDoIndice).toBe(1))
    await act(() => new Promise((resolver) => setTimeout(resolver, 50)))

    // Mede só o app: do evento de digitação até a lista desenhada. O React
    // desenha dentro do act do fireEvent; achar a linha fica fora da conta.
    for (const texto of ['r', 'ra', 'rad']) {
      // O menor de três: com outros testes ao lado, um só mede também a
      // máquina.
      let tempo = Infinity
      for (let vez = 0; vez < 3; vez++) {
        fireEvent.change(campo, { target: { value: '' } })
        const inicio = performance.now()
        fireEvent.change(campo, { target: { value: texto } })
        tempo = Math.min(tempo, performance.now() - inicio)
      }
      expect(screen.getByRole('option', { name: /^Radiohead,/ })).toBeVisible()
      expect(tempo).toBeLessThan(100)
    }
  })

  it('tolera acento e erro de digitação: "Beyonse" acha "Beyoncé" (3)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'Beyonse')

    expect(
      await screen.findByRole('option', { name: /^Beyoncé,/ }),
    ).toBeInTheDocument()
  })

  it('uma lista só, com o tipo em cada linha, e a página no fim (0103)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')

    expect(
      await screen.findByRole('option', {
        name: 'Radiohead, Artista • Reino Unido • Banda',
      }),
    ).toBeInTheDocument()
    // Quem se procura traz a obra e a trilha em que está.
    expect(
      screen.getByRole('option', {
        name: 'OK Computer, Disco • 1997 • Radiohead',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('option', {
        name: /^Rock alternativo, Trilha da Discoteca • /,
      }),
    ).toBeInTheDocument()
    expect(nomesNaLista()[0]).toBe('Radiohead')
    expect(screen.getAllByRole('option').at(-1)).toHaveTextContent(
      'Ver tudo sobre “radiohead”',
    )
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  it('o que se chama assim vem antes, seja qual for o tipo (0103)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'ok computer')
    await screen.findByRole('option', { name: /^OK Computer, Disco/ })
    expect(nomesNaLista()[0]).toBe('OK Computer')
  })

  it('itens da história do usuário vêm primeiro (5): um artista Quero ouvir', async () => {
    await banco.artistasQueroOuvir.put({
      artistaId: 'rammstein-do-usuario',
      retrato: 'Rammstein Tribute Band',
      criadoEm: '2026-12-17T15:00:00.000Z',
    })
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'r')

    await screen.findByRole('option', { name: /Radiohead/ })
    expect(nomesNaLista().slice(0, 2)).toEqual([
      'Rammstein Tribute Band',
      'Radiohead',
    ])
  })

  it('a fonte é consultada depois de 0,2 s sem digitar, só com o texto mais recente (6)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'on a friday')
    await screen.findByRole('option', { name: /On a Friday/ })

    const artistas = consultasAoMB.filter((c) => c.caminho === 'artist')
    expect(artistas).toEqual([{ caminho: 'artist', query: 'on a friday' }])
  })

  it('os artistas de fora entram abaixo dos daqui, sem repetir (6)', async () => {
    const usuario = abrirFiltro('artistas', 'radiohead')
    await achado(/^Radiohead/)
    await pedirOutros(usuario)
    await achado(/^On a Friday/)
    await esperarAPagina()

    expect(nomesNaPagina()[0]).toBe('Radiohead')
    expect(nomesNaPagina().filter((n) => n === 'Radiohead')).toHaveLength(1)
  })

  it('o filtro Discos mostra só discos originais (4, 9)', async () => {
    abrirFiltro('discos', 'ok computer')
    await achado(/OK Computer Part 2/)

    expect(consultasAoMB).toContainEqual({
      caminho: 'release-group',
      query: '(ok computer) AND primarytype:album',
    })
    const nomes = nomesNaPagina()
    expect(nomes[0]).toBe('OK Computer')
    expect(nomes.filter((nome) => nome === 'OK Computer')).toHaveLength(1)
    expect(nomes).not.toContain('OK Computer (8-bit)') // Remix
    expect(nomes).not.toContain('A Tribute to OK Computer') // Compilation
  })

  it('com a fonte fora, os resultados daqui continuam e o aviso aparece (7)', async () => {
    servirMB('artist', () => new HttpResponse(null, { status: 503 }))
    const usuario = abrirFiltro('artistas', 'radiohead')
    await pedirOutros(usuario)

    expect(
      await screen.findByText(
        'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.',
      ),
    ).toBeInTheDocument()
    expect(await achado(/^Radiohead/)).toBeVisible()
  })

  it('nas sugestões, quem já é daqui dispensa a fonte de fora (0098, 0103)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await screen.findByRole('option', { name: /^Radiohead,/ })
    await new Promise((resolver) => setTimeout(resolver, 300))
    expect(consultasAoMB).toEqual([])
    expect(screen.queryByTestId('esqueleto')).not.toBeInTheDocument()
  })

  it('na página, os outros artistas vêm a pedido, e o foco não se perde (0098)', async () => {
    const usuario = abrirFiltro('artistas', 'radiohead')
    const botao = await screen.findByRole('button', {
      name: 'Procurar outros artistas',
    })
    expect(consultasAoMB.map((c) => c.caminho)).not.toContain('artist')
    botao.focus()
    await usuario.keyboard('{Enter}')
    await achado(/^On a Friday/)
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(botao).not.toBeInTheDocument()
  })

  it('Esc fecha a busca a partir do botão, com o foco no campo (0098)', async () => {
    for (const caminho of ['artist', 'release-group', 'recording'])
      servirMB(caminho, () => new HttpResponse(null, { status: 503 }))
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'on a friday')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    botao.focus()
    await usuario.keyboard('{Escape}')
    expect(botao).not.toBeInTheDocument()
    expect(campo).toHaveFocus()
  })

  it('com o índice demorando, o MusicBrainz espera para saber quem é daqui (0098)', async () => {
    servidor.use(
      http.get(endereco(`/${ARQUIVO}`), async () => {
        await delay(500)
        return HttpResponse.json(indiceDeTeste)
      }),
    )
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await screen.findByRole('option', { name: /^Radiohead,/ })
    expect(consultasAoMB).toEqual([])
  })

  it('um nome raro vai ao MusicBrainz sem pedir (0098)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'on a friday')
    await screen.findByRole('option', { name: /On a Friday/ })
    expect(
      screen.queryByRole('button', { name: 'Procurar outros artistas' }),
    ).not.toBeInTheDocument()
  })

  it('a busca que falha se repete sozinha uma vez, sem mostrar a falha (0098)', async () => {
    let fora = true
    servirMB('artist', () => {
      // As novas tentativas de um pedido falham todas; a repetição responde.
      if (consultasAoMB.length > 3) fora = false
      return fora
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json(buscaArtistas)
    })
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'on a friday')
    await screen.findByRole('option', { name: /On a Friday/ })
    expect(screen.queryByText(/não conseguiu/)).not.toBeInTheDocument()
  })

  it('Tentar de novo repete a busca e traz os resultados (0098)', async () => {
    let fora = true
    const respostas = {
      artist: buscaArtistas,
      'release-group': { 'release-groups': [] },
      recording: { recordings: [] },
    }
    for (const [caminho, corpo] of Object.entries(respostas))
      servirMB(caminho, () =>
        fora
          ? new HttpResponse(null, { status: 503 })
          : HttpResponse.json(corpo),
      )
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'on a friday')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    fora = false
    await usuario.click(botao)
    await screen.findByRole('option', { name: /On a Friday/ })
    expect(
      screen.queryByRole('button', { name: 'Tentar de novo' }),
    ).not.toBeInTheDocument()
    expect(campo).toHaveFocus()
  })

  it('enquanto a fonte não responde, um aviso diz que a busca continua (crítica F4)', async () => {
    servirMB('artist', () => delay('infinite') as never)
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'on a friday')

    expect(await screen.findByText('Buscando…')).toHaveAttribute(
      'role',
      'status',
    )
  })

  it('se a fonte demora, o aviso diz isso, nas sugestões e na página (crítica F4)', async () => {
    servirMB('artist', () => delay('infinite') as never)
    const { usuario, campo } = abrirApp({ avisoDeDemoraMs: 50 })
    await usuario.type(campo, 'on a friday')
    const aviso = /^Está demorando\. /
    expect(await screen.findByText(aviso)).toHaveAttribute('role', 'status')

    await usuario.keyboard('{Enter}')
    expect(
      await screen.findByText('Está demorando. A busca continua.'),
    ).toBeVisible()
  })

  it('artistas de propósito especial do MusicBrainz ficam fora dos resultados (crítica F6)', async () => {
    const especiais = [
      {
        id: '125ec42a-7229-4250-afc5-e057484327fe',
        name: '[unknown]',
        disambiguation:
          'Special Purpose Artist - Do not add releases here, if possible.',
      },
      {
        id: 'eec63d3c-3308-4fc5-bc59-bd4d0be0b4a7',
        name: '[no artist]',
        disambiguation: 'Special Purpose Artist',
      },
      {
        id: '00000000-0000-4000-8000-000000000001',
        name: '[radio special]',
        disambiguation: 'special purpose artist',
      },
    ]
    servirMB('artist', {
      ...buscaArtistas,
      artists: [...buscaArtistas.artists, ...especiais],
    })
    const usuario = abrirFiltro('artistas', 'radiohead')
    await pedirOutros(usuario)
    await achado(/^On a Friday/)
    await esperarAPagina()

    const nomes = nomesNaPagina()
    expect(nomes).not.toContain('[unknown]')
    expect(nomes).not.toContain('[no artist]')
    expect(nomes).not.toContain('[radio special]')
  })

  it('a tecla / leva ao campo de qualquer tela, menos enquanto se escreve (decisão 0053)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.keyboard('/')
    expect(campo).toHaveFocus()
    expect(campo).toHaveValue('')
    await usuario.keyboard('AC/DC')
    expect(campo).toHaveValue('AC/DC')
  })

  it('o botão "Buscar um artista" do Início leva o foco ao campo do topo (crítica F3)', async () => {
    const { usuario, campo } = abrirApp()

    await usuario.click(
      await screen.findByRole('button', { name: 'Buscar um artista' }),
    )

    expect(campo).toHaveFocus()
  })

  it('sem o índice, a busca segue só com o MusicBrainz, sem erro', async () => {
    servidor.use(
      http.get(endereco(`/${ARQUIVO}`), () =>
        HttpResponse.text('não encontrado', { status: 404 }),
      ),
    )
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')

    expect(
      await screen.findByRole('option', { name: /^Radiohead,/ }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/não respondeu/)).not.toBeInTheDocument()
  })

  it('artista: foto com texto alternativo, nome, país • tipo e desambiguação (8)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'nirvana')

    const nirvana = await screen.findByRole('option', { name: /^Nirvana,/ })
    expect(nirvana).toHaveAccessibleName(
      'Nirvana, banda de grunge dos anos 80 e 90, Artista • Estados Unidos • Banda',
    )
    const foto = within(nirvana).getByRole('img', { name: 'Foto de Nirvana' })
    expect(foto).toHaveAttribute(
      'src',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Nirvana%20around%201992.jpg?width=88',
    )
  })

  it('artista sem foto mostra as iniciais (8)', async () => {
    const usuario = abrirFiltro('artistas', 'radiohead')
    await pedirOutros(usuario)

    const friday = await achado(/^On a Friday/)
    expect(
      within(friday).getByRole('img', { name: 'On a Friday', hidden: true }),
    ).toHaveTextContent('OA')
  })

  it('álbum: capa com texto alternativo, nome, ano • artista (9)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'ok comp')

    const ok = await screen.findByRole('option', { name: /^OK Computer,/ })
    expect(ok).toHaveAccessibleName('OK Computer, Disco • 1997 • Radiohead')
    expect(
      within(ok).getByRole('img', { name: 'Capa de OK Computer' }),
    ).toHaveAttribute(
      'src',
      `https://coverartarchive.org/release-group/${OK_COMPUTER}/front-250`,
    )
  })

  it('"÷" acha o álbum "÷", que normaliza para texto vazio (comentário da #8)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, '÷')

    const divide = await screen.findByRole('option', { name: /^÷,/ })
    expect(divide).toHaveAccessibleName('÷, Disco • 2017 • Ed Sheeran')
    expect(nomesNaLista()[0]).toBe('÷')
    expect(nomesNaLista()).not.toContain('×')
  })

  it('clicar num artista abre #/artista/<mbid> (14)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'nirvana')
    await usuario.click(
      await screen.findByRole('option', { name: /^Nirvana,/ }),
    )

    await waitFor(() => expect(rotaAtual()).toBe(`/artista/${NIRVANA}`))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('clicar num álbum abre #/album/<release group> (14)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, '÷')
    await usuario.click(await screen.findByRole('option', { name: /^÷,/ }))

    await waitFor(() => expect(rotaAtual()).toBe(`/album/${DIVIDE}`))
  })

  it('Enter abre a página de resultados, com o texto no campo e fora dela o campo vazio (0103)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'nirvana ')
    await screen.findByRole('option', { name: /^Nirvana,/ })
    await usuario.keyboard('{Enter}')

    await waitFor(() => expect(rotaAtual()).toBe('/buscar?q=nirvana'))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Resultados para “nirvana”',
      }),
    ).toHaveFocus()
    expect(campo).toHaveValue('nirvana')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    await usuario.click(screen.getAllByRole('link', { name: 'Diário' })[0])
    await waitFor(() => expect(campo).toHaveValue(''))
  })

  it('a última linha também abre a página, pelas setas (0103)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'nirvana')
    await screen.findByRole('option', { name: /^Nirvana,/ })
    await usuario.keyboard('{ArrowUp}{Enter}')
    await waitFor(() => expect(rotaAtual()).toBe('/buscar?q=nirvana'))
  })

  it('setas escolhem o resultado, Enter abre o escolhido e Esc fecha o menu', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'r')
    await screen.findByRole('option', { name: /Radiohead/ })

    await usuario.keyboard('{ArrowDown}')
    const primeira = screen.getAllByRole('option')[0]
    expect(campo).toHaveAttribute('aria-activedescendant', primeira.id)
    expect(primeira).toHaveAttribute('aria-selected', 'true')

    await usuario.keyboard('{ArrowDown}')
    const segunda = screen.getAllByRole('option')[1]
    expect(campo).toHaveAttribute('aria-activedescendant', segunda.id)

    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(campo).toHaveValue('r')
    expect(campo).toHaveFocus()

    await usuario.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}')
    await waitFor(() =>
      expect(rotaAtual()).toMatch(/^\/(artista|album|trilhas)\//),
    )
    expect(rotaAtual()).not.toBe(`/artista/${RADIOHEAD}`)
  })

  it('artista que só veio do MusicBrainz ganha a foto do Wikidata no lugar das iniciais (8)', async () => {
    // Sem o índice, o Radiohead vem só do MusicBrainz, sem foto.
    servidor.use(
      http.get(endereco(`/${ARQUIVO}`), () =>
        HttpResponse.text('não encontrado', { status: 404 }),
      ),
    )
    servirFotos(() => HttpResponse.json(fotosGravadas))
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')

    const radiohead = await screen.findByRole('option', { name: /^Radiohead,/ })
    expect(
      await within(radiohead).findByRole('img', { name: 'Foto de Radiohead' }),
    ).toHaveAttribute(
      'src',
      'https://commons.wikimedia.org/wiki/Special:FilePath/RadioheadO2211125%20composite.jpg?width=88',
    )
    // Uma consulta, com os artistas da resposta do MusicBrainz.
    expect(consultasDeFotos).toHaveLength(1)
    expect(consultasDeFotos[0]).toContain(`"${RADIOHEAD}"`)
  })

  it('artista que já tem foto no índice não vai ao Wikidata', async () => {
    const usuario = abrirFiltro('artistas', 'radiohead')
    await pedirOutros(usuario)
    await achado(/^On a Friday/)
    await waitFor(() => expect(consultasDeFotos).toHaveLength(1))

    expect(consultasDeFotos[0]).not.toContain(`"${RADIOHEAD}"`)
  })

  it('com o Wikidata fora, ficam as iniciais, sem faixa de erro', async () => {
    servirFotos(() => new HttpResponse(null, { status: 503 }))
    const usuario = abrirFiltro('artistas', 'radiohead')
    await pedirOutros(usuario)

    const friday = await achado(/^On a Friday/)
    await waitFor(() => expect(consultasDeFotos.length).toBeGreaterThan(0))
    expect(
      within(friday).getByRole('img', { name: 'On a Friday', hidden: true }),
    ).toHaveTextContent('OA')
    expect(screen.queryByText(/não respondeu/)).not.toBeInTheDocument()
  })
})

describe('itens do usuário na busca (F1-7)', () => {
  const QUANDO = '2026-12-17T15:00:00.000Z'

  it('um disco com situação entra com o ano e o artista do registro', async () => {
    const retrato = {
      albumId: 'disco-inventado',
      titulo: 'Disco Inventado',
      artista: 'Artista Inventada',
      artistaId: 'artista-inventada',
      ano: 1999,
    }
    await banco.biblioteca.put({
      albumId: retrato.albumId,
      situacao: 'quero-ouvir',
      retrato,
      criadoEm: QUANDO,
      alteradoEm: QUANDO,
    })
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'disco inv')

    expect(
      await screen.findByRole('option', {
        name: 'Disco Inventado, Disco • 1999 • Artista Inventada',
      }),
    ).toBeInTheDocument()
    expect(nomesNaLista()[0]).toBe('Disco Inventado')
  })

  it('um resultado aberto antes volta com o que a linha mostrava', async () => {
    await banco.buscasAbertas.put({
      id: 'a1',
      tipo: 'artista',
      alvoId: 'banda-inventada',
      retrato: { nome: 'Banda Inventada', meta: 'Brasil • Banda' },
      criadoEm: QUANDO,
    })
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'banda inv')

    expect(
      await screen.findByRole('option', {
        name: 'Banda Inventada, Artista • Brasil • Banda',
      }),
    ).toBeInTheDocument()
  })

  it('um artista do usuário que está no índice ganha o país e o tipo de lá', async () => {
    await banco.artistasQueroOuvir.put({
      artistaId: RADIOHEAD,
      retrato: 'Radiohead',
      criadoEm: QUANDO,
    })
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radioh')

    expect(
      await screen.findByRole('option', {
        name: 'Radiohead, Artista • Reino Unido • Banda',
      }),
    ).toBeInTheDocument()
  })

  it('abrir um resultado o guarda no banco, com a linha que ele mostrava', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await usuario.click(
      await screen.findByRole('option', {
        name: 'Radiohead, Artista • Reino Unido • Banda',
      }),
    )

    await waitFor(async () =>
      expect(await banco.buscasAbertas.toArray()).toEqual([
        expect.objectContaining({
          tipo: 'artista',
          alvoId: RADIOHEAD,
          retrato: expect.objectContaining({
            nome: 'Radiohead',
            meta: 'Reino Unido • Banda',
          }),
        }),
      ]),
    )
  })
})

describe('o texto é o nome de um disco (0078)', () => {
  const CRIOLO = '51af0b6a-083a-4da7-99ee-3a94843269c2'
  const NO_NA_ORELHA = '01a74c45-f95f-4104-9d28-aa4075cbfb32'
  const ORIGINAL = '56dd32d4-ad92-4bb5-9167-676457ef1f05'
  const FAIXAS = [
    'Bogotá',
    'Subirusdoistiozin',
    'Não existe amor em SP',
    'Mariô',
    'Freguês da meia-noite',
    'Grajauex',
    'Samba-sambei',
    'Sucrilhos',
    'Lion man',
    'Linha de frente',
  ]
  beforeEach(() => {
    servirMB('artist', buscaArtistaNoNaOrelha)
    servirMB('release-group', buscaAlbumNoNaOrelha)
    servirMB('recording', { recordings: [] })
    servirMB('release', edicoesNoNaOrelha)
    servirMB(`release/${ORIGINAL}`, faixasNoNaOrelha)
  })
  it('Artistas: quem gravou o disco vem antes dos nomes só parecidos', async () => {
    const usuario = abrirFiltro('artistas', 'nó na orelha')
    const criolo = await achado('Criolo Disco: Nó na orelha')
    await esperarAPagina()
    expect(nomesNaPagina().slice(0, 2)).toEqual(['Criolo', 'NA‐NO'])
    expect(nomesNaPagina().filter((n) => n === 'Criolo')).toHaveLength(1)
    await usuario.click(criolo)
    expect(rotaAtual()).toBe(`/artista/${CRIOLO}`)
  })

  it('Músicas: as faixas da edição original, na ordem, com disco e artista', async () => {
    const usuario = abrirFiltro('musicas', 'nó na orelha')
    const faixa = await achado('Não existe amor em SP')
    await esperarAPagina()
    expect(nomesNaPagina()).toEqual(FAIXAS)
    await usuario.click(faixa)
    const gravacao = faixasNoNaOrelha.media[0].tracks[2].recording.id
    expect(rotaAtual()).toBe(
      `/album/${NO_NA_ORELHA}?edicao=${ORIGINAL}&faixa=${gravacao}`,
    )
  })

  it('o disco guardado no servidor dispensa a busca de discos na fonte', async () => {
    servirMB(
      `release-group/${NO_NA_ORELHA}`,
      buscaAlbumNoNaOrelha['release-groups'][0],
    )
    abrirFiltro('artistas', 'nó na orelha', {
      catalogo: {
        buscar: async (tipo, texto) =>
          tipo === 'album' && texto === 'no na orelha'
            ? [
                {
                  id: NO_NA_ORELHA,
                  nome: 'Nó na orelha',
                  artista: 'Criolo',
                  ano: 2011,
                  pais: null,
                  tipo_do_artista: null,
                  desambiguacao: null,
                },
              ]
            : [],
      },
    })
    await achado(/^Criolo/)
    await esperarAPagina()
    expect(nomesNaPagina()[0]).toBe('Criolo')
    expect(consultasAoMB.map((c) => c.caminho)).not.toContain('release-group')
  })

  it('um disco do índice traz o artista na hora, sem outro pedido', async () => {
    servirMB('artist', { artists: [] })
    abrirFiltro('artistas', 'ok computer')
    expect(
      await achado('Radiohead Reino Unido • Banda • Disco: OK Computer'),
    ).toBeInTheDocument()
    await esperarAPagina()
    expect(consultasAoMB.map((c) => c.caminho)).toEqual(['artist'])
  })

  it('com a busca de artistas demorando, o disco guardado não espera por ela; o que chega depois entra abaixo', async () => {
    let soltar = () => {}
    const presa = new Promise<void>((resolver) => (soltar = resolver))
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/artist', async () => {
        await presa
        return HttpResponse.json({
          artists: [{ id: 'homonimo', name: 'Nó na Orelha', score: 100 }],
        })
      }),
    )
    servirMB(
      `release-group/${NO_NA_ORELHA}`,
      buscaAlbumNoNaOrelha['release-groups'][0],
    )
    abrirFiltro('artistas', 'nó na orelha', {
      catalogo: {
        buscar: async (tipo) =>
          tipo === 'album'
            ? [
                {
                  id: NO_NA_ORELHA,
                  nome: 'Nó na orelha',
                  artista: 'Criolo',
                  ano: 2011,
                  pais: null,
                  tipo_do_artista: null,
                  desambiguacao: null,
                },
              ]
            : [],
      },
    })
    await achado(/^Criolo/)
    expect(nomesNaPagina()).toEqual(['Criolo'])
    soltar()
    await esperarAPagina()
    expect(nomesNaPagina()).toEqual(['Criolo', 'Nó na Orelha'])
  })

  it('sem resposta para o disco, ficam os artistas parecidos e o aviso de falha', async () => {
    servirMB('release-group', () => new HttpResponse(null, { status: 503 }))
    abrirFiltro('artistas', 'nó na orelha')
    await achado(/^NOFX/)
    await esperarAPagina()
    expect(screen.getByText(/não conseguiu/i)).toBeInTheDocument()
  })
})

describe('as músicas (F1-15)', () => {
  const KARMA_POLICE = '9e2ad5bc-c6f9-40d2-a36f-3122ee2072a3'
  const EASY_STAR = '77282331'
  const PIERCE = '06b3d902'
  /** As escutas por começo do MBID; as outras gravações não têm. */
  function servirEscutas(porMbid: Record<string, number> | null) {
    servidor.use(
      http.post(
        'https://api.listenbrainz.org/1/popularity/recording',
        async ({ request }) => {
          if (!porMbid) return new HttpResponse(null, { status: 503 })
          const { recording_mbids } = (await request.json()) as {
            recording_mbids: string[]
          }
          return HttpResponse.json(
            recording_mbids.map((id) => ({
              recording_mbid: id,
              total_listen_count: porMbid[id.slice(0, 8)] ?? null,
            })),
          )
        },
      ),
    )
  }
  const buscarMusica = (texto: string) => abrirFiltro('musicas', texto)
  beforeEach(() => servirMB('recording', buscaMusicas))

  it('cada música uma vez, com "álbum • artista", das mais ouvidas para as menos (10 a 12)', async () => {
    servirEscutas({ '9e2ad5bc': 9000, [EASY_STAR]: 1000, [PIERCE]: 2000 })
    buscarMusica('karma police')
    await esperarAPagina()

    const linhas = within(await naPagina()).getAllByRole('listitem')
    // A do índice primeiro; o cover para ninar (sem escutas) não aparece.
    expect(linhas.map((l) => l.textContent)).toEqual([
      expect.stringMatching(/Karma PoliceOK Computer • Radiohead$/),
      expect.stringMatching(/Karma Police.+ • Pierce the Veil$/),
      expect.stringMatching(/Karma PoliceRadiodread • Easy Star All/),
      // Casa pelo artista: "karma" + "(French) Police".
      expect.stringMatching(/Karma.+ • French Police$/),
    ])
  })

  it('sem o ListenBrainz, mostra tudo na ordem do MusicBrainz, sem erro', async () => {
    servirEscutas(null)
    buscarMusica('karma police')
    await esperarAPagina()
    expect(nomesNaPagina().length).toBeGreaterThan(3)
    expect(screen.queryByText(/ListenBrainz/)).not.toBeInTheDocument()
  })

  it('clicar abre o álbum original na edição e na faixa, e a busca a lembra (13)', async () => {
    servirEscutas({})
    const usuario = buscarMusica('karma')
    await usuario.click(await achado('Karma Police'))
    expect(rotaAtual()).toBe(
      `/album/${OK_COMPUTER}?edicao=1834eae1-741b-3c03-9ca5-0df3decb43ea&faixa=${KARMA_POLICE}`,
    )
    await waitFor(async () =>
      expect(await banco.buscasAbertas.toArray()).toEqual([
        expect.objectContaining({
          tipo: 'musica',
          alvoId: KARMA_POLICE,
          retrato: {
            nome: 'Karma Police',
            meta: 'OK Computer • Radiohead',
            artistaId: RADIOHEAD,
            albumId: OK_COMPUTER,
            edicaoId: '1834eae1-741b-3c03-9ca5-0df3decb43ea',
          },
        }),
      ]),
    )
  })

  it('a faixa com ♥ vem primeiro e não se repete', async () => {
    servirEscutas({ '9e2ad5bc': 9000 })
    await banco.favoritas.add({
      id: 'f1',
      gravacaoId: 'minha-gravacao',
      albumId: OK_COMPUTER,
      edicaoId: 'minha-edicao',
      retrato: {
        titulo: 'Karma Police (remastered)',
        posicao: '1.6',
        album: {
          albumId: OK_COMPUTER,
          titulo: 'OK Computer',
          artista: 'Radiohead',
          artistaId: RADIOHEAD,
          ano: 1997,
        },
      },
      criadoEm: '2026-12-17T15:00:00.000Z',
    })
    buscarMusica('karma police')
    await esperarAPagina()
    expect(nomesNaPagina()).toEqual(['Karma Police (remastered)', 'Karma'])
  })
})

describe('a página de resultados (0103)', () => {
  const QUANDO = '2026-12-17T15:00:00.000Z'
  const CAIO = { id: 'conta-caio', arroba: 'caio_som', nome: 'Caio' }
  const listaDoCaio: ListaPublica = {
    id: 'p-caio',
    tipo: 'lista',
    autor: CAIO,
    publicadaEm: QUANDO,
    curtidas: 0,
    curti: false,
    nome: 'Para a estrada',
    itens: [],
    discos: [
      {
        albumId: OK_COMPUTER,
        titulo: 'OK Computer',
        artista: 'Radiohead',
        artistaId: RADIOHEAD,
        ano: 1997,
      },
    ],
  }
  const secao = (name: string) => screen.findByRole('region', { name })

  beforeEach(() => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/release-group', ({ request }) => {
        const url = new URL(request.url)
        if (!url.searchParams.has('artist'))
          return HttpResponse.json({ 'release-groups': [] })
        const offset = Number(url.searchParams.get('offset') ?? 0)
        return HttpResponse.json(
          paginasDaRadiohead.find((p) => p['release-group-offset'] === offset),
        )
      }),
      http.get(
        `https://api.listenbrainz.org/1/popularity/top-recordings-for-artist/${RADIOHEAD}`,
        () => HttpResponse.json(populares),
      ),
    )
  })

  function comComunidade() {
    const comunidade = new ComunidadeFalsa(ANA.id)
    comunidade.perfis.push(CAIO)
    comunidade.publicacoes.push(listaDoCaio)
    return { comunidade, conta: contaFalsa(ANA, comunidade).servico }
  }

  it('um artista: a obra na ordem de lançamento, as músicas, a trilha e as listas dos outros', async () => {
    const { conta } = comComunidade()
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    abrirApp({ rota: '/buscar?q=radiohead', conta })

    expect(
      await screen.findByRole('link', { name: 'Ver o artista' }),
    ).toHaveAttribute('href', `/artista/${RADIOHEAD}`)
    const melhor = await secao('Melhor resultado')
    const discos = await secao('Discos')
    await within(discos).findByRole('link', { name: /^Pablo Honey/ })
    expect(
      within(discos)
        .getAllByRole('link')
        .map((l) => l.dataset.nome)
        .filter(Boolean)
        .slice(0, 3),
    ).toEqual(['Pablo Honey', 'The Bends', 'OK Computer'])
    expect(within(melhor).getByText(/^0 de \d+ discos ouvidos$/)).toBeVisible()
    expect(within(await secao('Músicas')).getAllByRole('listitem').length).toBe(
      4,
    )
    expect(
      within(await secao('Trilhas e jornadas')).getByRole('link', {
        name: /^Rock alternativo/,
      }),
    ).toBeInTheDocument()
    expect(
      within(await secao('Listas')).getByRole('link', {
        name: /^Para a estrada/,
      }),
    ).toHaveAttribute('href', '/comunidade/p-caio')
    // O nome já responde: nada de procurar os homônimos lá fora.
    expect(consultasAoMB).toEqual([])
  })

  it('com a jornada começada, a ação principal leva a ela', async () => {
    await banco.jornadas.put({
      artistaId: RADIOHEAD,
      nome: 'Radiohead',
      modo: 'completo',
      discos: [{ id: OK_COMPUTER, titulo: 'OK Computer', data: '1997-05-21' }],
      criadoEm: QUANDO,
      alteradoEm: QUANDO,
    } as never)
    abrirApp({ rota: '/buscar?q=radiohead' })
    expect(
      await screen.findByRole('link', { name: 'Abrir a jornada' }),
    ).toHaveAttribute('href', `/artista/${RADIOHEAD}/jornada`)
  })

  it('as jornadas e as listas da pessoa também aparecem, e uma pessoa pelo nome', async () => {
    const { conta } = comComunidade()
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    await banco.jornadasProprias.put({
      id: 'j1',
      nome: 'Caio e a estrada',
      discos: [],
      ordem: 'propria',
      criadoEm: QUANDO,
      alteradoEm: QUANDO,
    })
    servirMB('artist', { artists: [] })
    servirMB('recording', { recordings: [] })
    abrirApp({ rota: '/buscar?q=caio&tipo=pessoas', conta })
    expect(await achado(/^Caio/)).toHaveAttribute('href', '/pessoa/caio_som')

    await userEvent.click(screen.getByRole('button', { name: 'Jornadas' }))
    expect(await achado(/^Caio e a estrada/)).toHaveAttribute(
      'href',
      '/jornadas/j1',
    )
    expect(rotaAtual()).toBe('/buscar?q=caio&tipo=jornadas')
  })

  it('sem conta, acha as jornadas para todos; a que já se começou não se repete', async () => {
    const conta = contaFalsa(null)
    const publica = (letra: string, nome: string): JornadaPublica => ({
      codigo: letra.repeat(32),
      autor: 'Bia',
      jornada: { nome, ordem: 'propria', discos: listaDoCaio.discos! },
    })
    conta.jornadas.publicas = [
      publica('a', 'Zyx para começar'),
      publica('b', 'Zyx de novo'),
    ]
    await banco.jornadasProprias.put({
      ...conta.jornadas.publicas[1].jornada,
      id: 'j-copia',
      de: { codigo: 'b'.repeat(32), autor: 'Bia' },
      criadoEm: QUANDO,
      alteradoEm: QUANDO,
    })
    servirMB('artist', { artists: [] })
    servirMB('recording', { recordings: [] })
    abrirApp({ rota: '/buscar?q=zyx&tipo=jornadas', conta: conta.servico })
    expect(await achado(/^Zyx para começar.*Jornada de Bia/)).toHaveAttribute(
      'href',
      `/jornada?ver=zyx-para-comecar-${'a'.repeat(32)}`,
    )
    expect(screen.getAllByRole('link', { name: /^Zyx de novo/ })).toHaveLength(
      1,
    )
  })

  it('o ♥ da música tirado e dado sem sair da página', async () => {
    const album = listaDoCaio.discos![0]
    await banco.favoritas.add({
      id: 'f1',
      gravacaoId: 'gr-1',
      albumId: album.albumId,
      edicaoId: 'ed-1',
      retrato: { titulo: 'Karma Police', posicao: '1.6', album },
      criadoEm: QUANDO,
    })
    servirMB('recording', { recordings: [] })
    abrirFiltro('musicas', 'karma police')
    const coracao = await screen.findByRole('button', {
      name: 'Favoritar Karma Police',
    })
    await waitFor(() => expect(coracao).toHaveAttribute('aria-pressed', 'true'))
    // Sem o ♥, a linha só continua se o índice já a trouxe também.
    await screen.findByText('Resultados prontos.')
    await userEvent.click(coracao)
    await waitFor(async () => expect(await banco.favoritas.count()).toBe(0))
    await waitFor(() =>
      expect(coracao).toHaveAttribute('aria-pressed', 'false'),
    )
  })

  it('sem conta, o filtro Listas chama para entrar, e não há Pessoas', async () => {
    abrirApp({
      rota: '/buscar?q=estrada&tipo=listas',
      conta: contaFalsa(null).servico,
    })
    expect(
      await screen.findByText('As listas aparecem com a sua conta'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Pessoas' }),
    ).not.toBeInTheDocument()
  })

  it('com a fila de verdade, as buscas de cada tipo não se descartam', async () => {
    servirMB('artist', { artists: [] })
    servirMB('recording', { recordings: [] })
    abrirApp({ rota: '/buscar?q=zzxqw', filaMs: 60 })
    expect(
      await screen.findByText('Nada encontrado para “zzxqw”'),
    ).toBeInTheDocument()
  })

  it('uma lista com o nome procurado não dispensa a busca do artista', async () => {
    const { conta, comunidade } = comComunidade()
    await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    comunidade.publicacoes.push({
      ...listaDoCaio,
      id: 'p-2',
      nome: 'On a Friday',
    })
    servirMB('recording', { recordings: [] })
    abrirApp({ conta })
    const campo = await screen.findByRole('combobox')
    await userEvent.type(campo, 'on a friday')
    expect(
      await screen.findByRole('option', { name: /^On a Friday, Artista/ }),
    ).toBeInTheDocument()
  })

  it('nada encontrado diz isso', async () => {
    servirMB('artist', { artists: [] })
    servirMB('recording', { recordings: [] })
    abrirApp({ rota: '/buscar?q=zzxqw' })
    expect(
      await screen.findByText('Nada encontrado para “zzxqw”'),
    ).toBeInTheDocument()
  })

  it('sem texto, a página convida a escrever', async () => {
    abrirApp({ rota: '/buscar' })
    expect(await screen.findByText('O que você quer achar?')).toBeVisible()
  })
})
