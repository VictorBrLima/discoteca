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
}: {
  arquivo?: string
  avisoDeDemoraMs?: number
  catalogo?: FontesDaBusca['catalogo']
} = {}) {
  irPara('/')
  const cliente = criarCliente({
    cache,
    filas: { MusicBrainz: new Fila(0), ListenBrainz: new Fila(0) },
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
    />,
  )
  return {
    usuario: userEvent.setup(),
    campo: screen.getByRole('combobox', {
      name: 'Buscar artistas, álbuns e músicas',
    }),
  }
}

/** Os nomes das linhas de resultado, na ordem da tela. */
function nomesNaLista(): string[] {
  return screen.getAllByRole('option').map((opcao) => opcao.dataset.nome ?? '')
}

/** Com um artista daqui na lista, os de fora só vêm a pedido (0098). */
const pedirOutros = async (usuario: ReturnType<typeof userEvent.setup>) =>
  usuario.click(
    await screen.findByRole('button', { name: 'Procurar outros artistas' }),
  )

/** Espera a camada do MusicBrainz terminar (sem linhas de esqueleto). */
async function esperarRemotos() {
  await waitFor(() =>
    expect(screen.queryByTestId('esqueleto')).not.toBeInTheDocument(),
  )
}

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
        name: 'Nação Zumbi, Brasil • Banda',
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
      const inicio = performance.now()
      fireEvent.change(campo, { target: { value: texto } })
      const tempo = performance.now() - inicio
      expect(screen.getByRole('option', { name: /^Radiohead,/ })).toBeVisible()
      expect(tempo).toBeLessThan(100)
    }
  })

  it('tolera acento e erro de digitação: "Beyonse" acha "Beyoncé" (3)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'Beyonse')

    expect(
      await screen.findByRole('option', { name: /Beyoncé/ }),
    ).toBeInTheDocument()
  })

  it('abas Artistas (aberta), Álbuns e Músicas (4)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'r')

    const abas = await screen.findAllByRole('tab')
    expect(abas.map((aba) => aba.textContent)).toEqual([
      'Artistas',
      'Álbuns',
      'Músicas',
    ])
    expect(screen.getByRole('tab', { name: 'Artistas' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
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

  it('o MusicBrainz é consultado depois de 0,2 s sem digitar, só com o texto mais recente (6)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)
    await screen.findByRole('option', { name: /On a Friday/ })

    expect(consultasAoMB).toEqual([{ caminho: 'artist', query: 'radiohead' }])
  })

  it('os resultados do MusicBrainz entram abaixo, sem deslocar os locais nem repetir MBID (6)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')

    const primeira = await screen.findByRole('option', { name: /Radiohead/ })
    await pedirOutros(usuario)
    expect(screen.getAllByTestId('esqueleto').length).toBeGreaterThan(0)

    await screen.findByRole('option', { name: /On a Friday/ })
    await esperarRemotos()
    const opcoes = screen.getAllByRole('option')
    expect(opcoes[0]).toBe(primeira)
    expect(nomesNaLista().filter((nome) => nome === 'Radiohead')).toHaveLength(
      1,
    )
    expect(nomesNaLista()[1]).toBe('On a Friday')
  })

  it('trocar de aba consulta aquele tipo no MusicBrainz e mostra só discos originais (4, 9)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'ok computer')
    await esperarRemotos()

    await usuario.click(screen.getByRole('tab', { name: 'Álbuns' }))

    expect(screen.getByRole('tab', { name: 'Álbuns' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(
      await screen.findByRole('option', { name: /OK Computer Part 2/ }),
    ).toBeInTheDocument()
    await esperarRemotos()
    expect(consultasAoMB.at(-1)).toEqual({
      caminho: 'release-group',
      query: '(ok computer) AND primarytype:album',
    })
    const nomes = nomesNaLista()
    expect(nomes[0]).toBe('OK Computer')
    expect(nomes.filter((nome) => nome === 'OK Computer')).toHaveLength(1)
    expect(nomes).not.toContain('OK Computer (8-bit)') // Remix
    expect(nomes).not.toContain('A Tribute to OK Computer') // Compilation
  })

  it('com o MusicBrainz fora, os resultados locais continuam e a faixa de erro aparece (7)', async () => {
    servirMB('artist', () => new HttpResponse(null, { status: 503 }))
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)

    expect(
      await screen.findByText(
        'A Discoteca não conseguiu acessar estas informações. Tente de novo em alguns minutos.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Radiohead/ })).toBeVisible()
    expect(screen.queryByTestId('esqueleto')).not.toBeInTheDocument()
  })

  it('um artista daqui dispensa o MusicBrainz, que só é consultado a pedido (0098)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await screen.findByRole('button', { name: 'Procurar outros artistas' })
    await new Promise((resolver) => setTimeout(resolver, 300))
    expect(consultasAoMB).toEqual([])
    expect(screen.queryByTestId('esqueleto')).not.toBeInTheDocument()

    // O foco, que estava no botão, volta ao campo quando ele some.
    screen.getByRole('button', { name: 'Procurar outros artistas' }).focus()
    await usuario.keyboard('{Enter}')
    await screen.findByRole('option', { name: /On a Friday/ })
    expect(campo).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Procurar outros artistas' }),
    ).not.toBeInTheDocument()
  })

  it('Esc fecha a busca a partir do botão, com o foco no campo (0098)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    const botao = await screen.findByRole('button', {
      name: 'Procurar outros artistas',
    })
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
    await screen.findByRole('button', { name: 'Procurar outros artistas' })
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
    servirMB('artist', () =>
      fora
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json(buscaArtistas),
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

  it('enquanto o MusicBrainz não responde, um aviso diz que a busca continua (crítica F4)', async () => {
    servirMB('artist', () => delay('infinite') as never)
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)

    const aviso = await screen.findByText('Buscando…')
    expect(aviso).toHaveAttribute('role', 'status')
    expect(screen.getByRole('option', { name: /Radiohead/ })).toBeVisible()
  })

  it('se o MusicBrainz demora, o aviso diz que os resultados locais continuam (crítica F4)', async () => {
    servirMB('artist', () => delay('infinite') as never)
    const { usuario, campo } = abrirApp({ avisoDeDemoraMs: 50 })
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)

    expect(
      await screen.findByText(
        'Está demorando. Os resultados locais continuam aqui.',
      ),
    ).toHaveAttribute('role', 'status')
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
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)
    await screen.findByRole('option', { name: /On a Friday/ })
    await esperarRemotos()

    const nomes = nomesNaLista()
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
      await screen.findByRole('option', { name: /On a Friday/ }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/não respondeu/)).not.toBeInTheDocument()
  })

  it('artista: foto com texto alternativo, nome, país • tipo e desambiguação (8)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'nirvana')

    const nirvana = await screen.findByRole('option', { name: /Nirvana/ })
    expect(nirvana).toHaveAccessibleName(
      'Nirvana, banda de grunge dos anos 80 e 90, Estados Unidos • Banda',
    )
    const foto = within(nirvana).getByRole('img', { name: 'Foto de Nirvana' })
    expect(foto).toHaveAttribute(
      'src',
      'https://commons.wikimedia.org/wiki/Special:FilePath/Nirvana%20around%201992.jpg?width=88',
    )
  })

  it('artista sem foto mostra as iniciais (8)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)

    const friday = await screen.findByRole('option', { name: /On a Friday/ })
    expect(
      within(friday).getByRole('img', { name: 'On a Friday' }),
    ).toHaveTextContent('OA')
  })

  it('álbum: capa com texto alternativo, nome, ano • artista (9)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.click(campo)
    await usuario.click(screen.getByRole('tab', { name: 'Álbuns' }))
    await usuario.type(campo, 'ok comp')

    const ok = await screen.findByRole('option', { name: /^OK Computer,/ })
    expect(ok).toHaveAccessibleName('OK Computer, 1997 • Radiohead')
    expect(
      within(ok).getByRole('img', { name: 'Capa de OK Computer' }),
    ).toHaveAttribute(
      'src',
      `https://coverartarchive.org/release-group/${OK_COMPUTER}/front-250`,
    )
  })

  it('"÷" acha o álbum "÷", que normaliza para texto vazio (comentário da #8)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.click(campo)
    await usuario.click(screen.getByRole('tab', { name: 'Álbuns' }))
    await usuario.type(campo, '÷')

    const divide = await screen.findByRole('option', { name: /^÷,/ })
    expect(divide).toHaveAccessibleName('÷, 2017 • Ed Sheeran')
    expect(nomesNaLista()[0]).toBe('÷')
    expect(nomesNaLista()).not.toContain('×')
  })

  it('clicar num artista abre #/artista/<mbid> (14)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'nirvana')
    await usuario.click(await screen.findByRole('option', { name: /Nirvana/ }))

    await waitFor(() => expect(rotaAtual()).toBe(`/artista/${NIRVANA}`))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('clicar num álbum abre #/album/<release group> (14)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.click(campo)
    await usuario.click(screen.getByRole('tab', { name: 'Álbuns' }))
    await usuario.type(campo, '÷')
    await usuario.click(await screen.findByRole('option', { name: /^÷,/ }))

    await waitFor(() => expect(rotaAtual()).toBe(`/album/${DIVIDE}`))
  })

  it('Enter abre o primeiro resultado da aba ativa (15)', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radio')
    await screen.findByRole('option', { name: /Radiohead/ })
    await usuario.keyboard('{Enter}')

    await waitFor(() => expect(rotaAtual()).toBe(`/artista/${RADIOHEAD}`))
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
    expect(rotaAtual()).toMatch(/^\/artista\//)
    expect(rotaAtual()).not.toBe(`/artista/${RADIOHEAD}`)
  })

  it('as abas também mudam pelo teclado, com as setas', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'r')
    await usuario.click(screen.getByRole('tab', { name: 'Artistas' }))

    await usuario.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Álbuns' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'Álbuns' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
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
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)
    await screen.findByRole('option', { name: /On a Friday/ })
    await waitFor(() => expect(consultasDeFotos).toHaveLength(1))

    expect(consultasDeFotos[0]).not.toContain(`"${RADIOHEAD}"`)
  })

  it('com o Wikidata fora, ficam as iniciais, sem faixa de erro', async () => {
    servirFotos(() => new HttpResponse(null, { status: 503 }))
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await pedirOutros(usuario)

    const friday = await screen.findByRole('option', { name: /On a Friday/ })
    await waitFor(() => expect(consultasDeFotos.length).toBeGreaterThan(0))
    expect(
      within(friday).getByRole('img', { name: 'On a Friday' }),
    ).toHaveTextContent('OA')
    expect(screen.queryByText(/não respondeu/)).not.toBeInTheDocument()
  })
})

describe('itens do usuário na busca (F1-7)', () => {
  const QUANDO = '2026-12-17T15:00:00.000Z'

  it('um disco com situação entra na aba Álbuns, com o ano e o artista do registro', async () => {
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
    await usuario.click(screen.getByRole('tab', { name: 'Álbuns' }))

    expect(
      await screen.findByRole('option', {
        name: 'Disco Inventado, 1999 • Artista Inventada',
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
        name: 'Banda Inventada, Brasil • Banda',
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
        name: 'Radiohead, Reino Unido • Banda',
      }),
    ).toBeInTheDocument()
  })

  it('abrir um resultado o guarda no banco, com a linha que ele mostrava', async () => {
    const { usuario, campo } = abrirApp()
    await usuario.type(campo, 'radiohead')
    await usuario.click(
      await screen.findByRole('option', {
        name: 'Radiohead, Reino Unido • Banda',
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
  async function buscar(
    aba: 'Artistas' | 'Músicas',
    texto: string,
    catalogo?: FontesDaBusca['catalogo'],
  ) {
    const { usuario, campo } = abrirApp({ catalogo })
    await usuario.click(campo)
    await usuario.click(await screen.findByRole('tab', { name: aba }))
    await usuario.type(campo, texto)
    return usuario
  }

  it('Artistas: quem gravou o disco vem antes dos nomes só parecidos', async () => {
    const usuario = await buscar('Artistas', 'nó na orelha')
    const criolo = await screen.findByRole('option', {
      name: 'Criolo, Disco: Nó na orelha',
    })
    await esperarRemotos()
    expect(nomesNaLista().slice(0, 2)).toEqual(['Criolo', 'NA‐NO'])
    expect(nomesNaLista().filter((n) => n === 'Criolo')).toHaveLength(1)
    await usuario.click(criolo)
    expect(rotaAtual()).toBe(`/artista/${CRIOLO}`)
  })

  it('Músicas: as faixas da edição original, na ordem, com disco e artista', async () => {
    const usuario = await buscar('Músicas', 'nó na orelha')
    const faixa = await screen.findByRole('option', {
      name: 'Não existe amor em SP, Nó na orelha • Criolo',
    })
    await esperarRemotos()
    expect(nomesNaLista()).toEqual(FAIXAS)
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
    await buscar('Artistas', 'nó na orelha', {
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
    })
    await screen.findByRole('option', { name: /^Criolo/ })
    await esperarRemotos()
    expect(nomesNaLista()[0]).toBe('Criolo')
    expect(consultasAoMB.map((c) => c.caminho)).not.toContain('release-group')
  })

  it('um disco do índice traz o artista na hora, sem outro pedido', async () => {
    servirMB('artist', { artists: [] })
    await buscar('Artistas', 'ok computer')
    expect(
      await screen.findByRole('option', {
        name: 'Radiohead, Reino Unido • Banda • Disco: OK Computer',
      }),
    ).toBeInTheDocument()
    await esperarRemotos()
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
    await buscar('Artistas', 'nó na orelha', {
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
    })
    await screen.findByRole('option', { name: /^Criolo/ })
    expect(nomesNaLista()).toEqual(['Criolo'])
    soltar()
    await esperarRemotos()
    expect(nomesNaLista()).toEqual(['Criolo', 'Nó na Orelha'])
  })

  it('sem resposta para o disco, ficam os artistas parecidos e o aviso de falha', async () => {
    servirMB('release-group', () => new HttpResponse(null, { status: 503 }))
    await buscar('Artistas', 'nó na orelha')
    await screen.findByRole('option', { name: /^NOFX/ })
    await esperarRemotos()
    expect(screen.getByText(/não conseguiu/i)).toBeInTheDocument()
  })
})

describe('aba Músicas (F1-15)', () => {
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
  async function buscarMusica(texto: string) {
    const { usuario, campo } = abrirApp()
    await usuario.click(campo)
    await usuario.click(await screen.findByRole('tab', { name: 'Músicas' }))
    await usuario.type(campo, texto)
    return usuario
  }
  beforeEach(() => servirMB('recording', buscaMusicas))

  it('cada música uma vez, com "álbum • artista", das mais ouvidas para as menos (10 a 12)', async () => {
    servirEscutas({ '9e2ad5bc': 9000, [EASY_STAR]: 1000, [PIERCE]: 2000 })
    await buscarMusica('karma police')
    await esperarRemotos()

    const linhas = screen.getAllByRole('option')
    // A do índice primeiro; o cover para ninar (sem escutas) não aparece.
    expect(linhas.map((l) => l.getAttribute('aria-label'))).toEqual([
      'Karma Police, OK Computer • Radiohead',
      expect.stringMatching(/^Karma Police, .+ • Pierce the Veil$/),
      expect.stringMatching(/^Karma Police, Radiodread • Easy Star All/),
      // Casa pelo artista: "karma" + "(French) Police".
      expect.stringMatching(/^Karma, .+ • French Police$/),
    ])
    expect(
      within(linhas[0]).getByRole('img', { name: 'Capa de Karma Police' }),
    ).toBeInTheDocument()
  })

  it('sem o ListenBrainz, mostra tudo na ordem do MusicBrainz, sem erro', async () => {
    servirEscutas(null)
    await buscarMusica('karma police')
    await esperarRemotos()
    expect(nomesNaLista().length).toBeGreaterThan(3)
    expect(screen.queryByText(/ListenBrainz/)).not.toBeInTheDocument()
  })

  it('clicar abre o álbum original na edição e na faixa, e a busca a lembra (13)', async () => {
    servirEscutas({})
    const usuario = await buscarMusica('karma')
    await usuario.click(
      await screen.findByRole('option', { name: /OK Computer • Radiohead/ }),
    )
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
    await buscarMusica('karma police')
    await esperarRemotos()
    expect(nomesNaLista()).toEqual(['Karma Police (remastered)', 'Karma'])
  })
})
