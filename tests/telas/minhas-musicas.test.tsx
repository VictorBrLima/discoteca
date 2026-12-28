import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import {
  criarRegistro,
  type FaixaParaGuardar,
  type Registro,
} from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { irPara, rotaAtual } from '../endereco'

const disco = (
  artista: string,
  titulo: string,
  data: string,
): RetratoDeAlbum => ({
  albumId: `disco-${titulo}`,
  titulo,
  artista,
  artistaId: `artista-${artista}`,
  ano: Number(data.slice(0, 4)),
  data,
})
const OK_COMPUTER = disco('Radiohead', 'OK Computer', '1997-05-21')
const KID_A = disco('Radiohead', 'Kid A', '2000-10-02')
const POST = disco('Björk', 'Post', '1995-06-13')
const faixa = (
  album: RetratoDeAlbum,
  titulo: string,
  posicao: string,
): FaixaParaGuardar => ({
  gravacaoId: `gravacao-${titulo}`,
  albumId: album.albumId,
  edicaoId: `edicao-${album.titulo}`,
  retrato: { titulo, posicao, album },
})
const IDIOTEQUE = faixa(KID_A, 'Idioteque', '1.8')
const LUCKY = faixa(OK_COMPUTER, 'Lucky', '1.11')
const AIRBAG = faixa(OK_COMPUTER, 'Airbag', '1.1')
const HYPERBALLAD = faixa(POST, 'Hyperballad', '1.2')

let banco: BancoDoUsuario
let registro: Registro

beforeEach(async () => {
  // Um nome por teste (CODING_STANDARDS.md, Testes).
  banco = new BancoDoUsuario(`teste-musicas-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
})
afterEach(async () => {
  vi.restoreAllMocks()
  await banco.delete()
})

function abrirApp(hash = '/minhas-musicas') {
  // O userEvent põe uma área de transferência de teste no navegador.
  const usuario = userEvent.setup()
  irPara(hash)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
  return usuario
}
const favoritar = async (...faixas: FaixaParaGuardar[]) => {
  for (const f of faixas) await registro.favoritarFaixa(f)
}
const artista = (name: string) => screen.findByRole('region', { name })
const titulosDe = async (name: string) =>
  within(await artista(name))
    .getAllByRole('listitem')
    .map((li) => within(li).getByRole('link').textContent)
const aba = (name: string) => screen.findByRole('tab', { name })
const coracao = (titulo: string) =>
  screen.findByRole('button', { name: `Favoritar ${titulo}` })

describe('as músicas na Biblioteca (decisões 0025 e 0098)', () => {
  it('o topo leva à Biblioteca, e o link fica marcado nas abas dela', async () => {
    const usuario = abrirApp('/')
    const link = () => screen.findByRole('link', { name: 'Biblioteca' })
    expect(await link()).not.toHaveAttribute('aria-current')
    await usuario.click(await link())
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Biblioteca' }),
    ).toBeInTheDocument()
    await usuario.click(await aba('Músicas'))
    expect(rotaAtual()).toBe('/minhas-musicas')
    expect(await aba('Músicas')).toHaveAttribute('aria-selected', 'true')
    expect(await link()).toHaveAttribute('aria-current')

    await usuario.click(await aba('Listas'))
    expect(rotaAtual()).toBe('/listas')
    expect(await link()).toHaveAttribute('aria-current')
  })

  it('/listas abre na aba Listas; as setas trocam de aba e mantêm o foco', async () => {
    const usuario = abrirApp('/listas')
    expect(await aba('Listas')).toHaveAttribute('aria-selected', 'true')
    ;(await aba('Listas')).focus()
    await usuario.keyboard('{ArrowLeft}')
    await waitFor(() => expect(rotaAtual()).toBe('/minhas-musicas'))
    await waitFor(async () => expect(await aba('Músicas')).toHaveFocus())
    expect(await aba('Músicas')).toHaveAttribute('aria-selected', 'true')
  })
})

describe('Favoritas (história 76)', () => {
  it('artistas em ordem alfabética, faixas por lançamento e posição', async () => {
    await favoritar(IDIOTEQUE, LUCKY, HYPERBALLAD, AIRBAG)
    abrirApp()
    await artista('Radiohead')
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['Björk', 'Radiohead'])
    expect(await titulosDe('Radiohead')).toEqual([
      expect.stringContaining('Airbag'),
      expect.stringContaining('Lucky'),
      expect.stringContaining('Idioteque'),
    ])
    expect(screen.getByText('4 faixas de 2 artistas')).toBeInTheDocument()
  })

  it('a faixa leva ao álbum, na edição guardada e com ela destacada', async () => {
    await favoritar(LUCKY)
    abrirApp()
    const link = within(await artista('Radiohead')).getByRole('link', {
      name: /^Lucky/,
    })
    expect(link).toHaveTextContent('OK Computer')
    expect(link).toHaveTextContent('1997')
    expect(link).toHaveAttribute(
      'href',
      '/album/disco-OK Computer?edicao=edicao-OK+Computer&faixa=gravacao-Lucky',
    )
    expect(
      within(
        screen.getByRole('heading', { level: 2, name: 'Radiohead' }),
      ).getByRole('link'),
    ).toHaveAttribute('href', '/artista/artista-Radiohead')
  })

  it('tirar o ♥ tira a faixa, leva o foco à seguinte, e Desfazer devolve', async () => {
    await favoritar(AIRBAG, LUCKY, IDIOTEQUE)
    const usuario = abrirApp()
    await usuario.click(await coracao('Lucky'))
    await waitFor(async () =>
      expect(await titulosDe('Radiohead')).toHaveLength(2),
    )
    expect(screen.queryByRole('link', { name: /^Lucky/ })).toBeNull()
    await waitFor(async () => expect(await coracao('Idioteque')).toHaveFocus())

    await screen.findByText('Lucky saiu das suas favoritas.')
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await waitFor(async () =>
      expect(await titulosDe('Radiohead')).toHaveLength(3),
    )
  })

  it('tirar o último ♥ mostra a tela vazia, com o foco no título', async () => {
    await favoritar(LUCKY)
    const usuario = abrirApp()
    await usuario.click(await coracao('Lucky'))
    expect(
      await screen.findByText('Nenhuma favorita ainda'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Biblioteca' }),
      ).toHaveFocus(),
    )
  })

  it('se tirar o ♥ falhar, a faixa e o foco ficam onde estavam', async () => {
    await favoritar(AIRBAG, LUCKY)
    const usuario = abrirApp()
    const botao = await coracao('Airbag')
    vi.spyOn(banco.favoritas, 'bulkDelete').mockRejectedValue(
      new Error('QuotaExceededError'),
    )
    await usuario.click(botao)
    await screen.findByText('Não deu para guardar o ♥. Tente de novo.')
    expect(await titulosDe('Radiohead')).toHaveLength(2)
    expect(await coracao('Airbag')).toHaveFocus()
  })

  it('o + põe a favorita numa lista, como no álbum', async () => {
    await favoritar(LUCKY)
    const { lista } = await registro.criarLista('Calmas')
    const usuario = abrirApp()
    await usuario.click(
      await screen.findByRole('button', { name: 'Listas de Lucky: nenhuma' }),
    )
    await usuario.click(await screen.findByRole('checkbox', { name: 'Calmas' }))
    await screen.findByRole('button', { name: 'Listas de Lucky: 1 lista' })
    expect(await banco.itensLista.toArray()).toEqual([
      expect.objectContaining({ ...LUCKY, listaId: lista.id }),
    ])
  })

  it('sem favoritas, diz como marcar e não oferece copiar', async () => {
    abrirApp()
    expect(
      await screen.findByText('Nenhuma favorita ainda'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar' })).toBeNull()
  })
})

describe('copiar as favoritas (história 77)', () => {
  it('põe "Artista — Faixa" na área de transferência, na ordem da tela', async () => {
    await favoritar(IDIOTEQUE, HYPERBALLAD, AIRBAG)
    const usuario = abrirApp()
    await usuario.click(await screen.findByRole('button', { name: 'Copiar' }))
    expect(await screen.findByText('3 faixas copiadas.')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(
      'Björk — Hyperballad\nRadiohead — Airbag\nRadiohead — Idioteque',
    )
  })

  it('se o navegador recusar, diz isso em português', async () => {
    await favoritar(LUCKY)
    const usuario = abrirApp()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new Error('Write permission denied.'),
    )
    await usuario.click(await screen.findByRole('button', { name: 'Copiar' }))
    expect(
      await screen.findByText('O navegador não deixou copiar. Tente de novo.'),
    ).toBeInTheDocument()
  })
})

describe('aba Listas', () => {
  it('mostra as listas em ordem alfabética, com quantas faixas têm', async () => {
    await registro.criarLista('Viagem')
    const { lista } = await registro.criarLista('Calmas', LUCKY)
    await registro.porNaLista(lista.id, AIRBAG)
    await registro.criarLista('Abertura', AIRBAG)
    abrirApp('/listas')
    const painel = await screen.findByRole('tabpanel', { name: 'Listas' })
    await waitFor(() =>
      expect(
        within(painel)
          .getAllByRole('listitem')
          .map((li) => li.textContent),
      ).toEqual([
        'Abertura 1 faixa',
        'Calmas 2 faixas',
        'Viagem Nenhuma faixa',
      ]),
    )
    expect(
      within(painel).getByRole('link', { name: /^Calmas/ }),
    ).toHaveAttribute('href', `/listas/${lista.id}`)
  })

  it('sem listas, diz como criar a primeira', async () => {
    abrirApp('/listas')
    expect(await screen.findByText('Nenhuma lista ainda')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Nova lista' }),
    ).toBeInTheDocument()
  })

  it('o filtro separa músicas de discos, e só aparece com os dois', async () => {
    await registro.criarLista('Calmas', LUCKY)
    const usuario = abrirApp('/listas')
    const nomes = () =>
      within(screen.getByRole('list', { name: 'Suas listas' }))
        .getAllByRole('link')
        .map((l) => l.textContent)
    await screen.findByRole('link', { name: /^Calmas/ })
    expect(screen.queryByRole('group', { name: 'Quais listas' })).toBeNull()
    await registro.criarListaDeDiscos('Da vida', POST)
    await usuario.click(
      await screen.findByRole('button', { name: 'De discos' }),
    )
    expect(nomes()).toEqual(['Da vida 1 disco'])
    await usuario.click(screen.getByRole('button', { name: 'De músicas' }))
    expect(nomes()).toEqual(['Calmas 1 faixa'])
    await usuario.click(screen.getByRole('button', { name: 'Todas' }))
    expect(nomes()).toHaveLength(2)
  })

  it('depois do nome, a lista abre na edição, e um toque põe uma favorita', async () => {
    await favoritar(LUCKY, HYPERBALLAD)
    const usuario = abrirApp('/listas')
    await usuario.click(
      await screen.findByRole('button', { name: 'Nova lista' }),
    )
    const campo = screen.getByRole('textbox', { name: 'Nome da lista' })
    expect(campo).toHaveFocus()
    await usuario.keyboard('{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dê um nome à lista.',
    )
    await usuario.type(campo, 'Calmas{Enter}')
    await screen.findByRole('heading', { level: 1, name: 'Calmas' })
    const painel = await screen.findByRole('region', {
      name: 'Adicionar músicas',
    })
    await waitFor(() =>
      expect(within(painel).getByRole('searchbox')).toHaveFocus(),
    )
    const lucky = () =>
      within(painel).findByRole('button', { name: 'Lucky na lista' })
    expect(await lucky()).toHaveAttribute('aria-pressed', 'false')
    await usuario.click(await lucky())
    await waitFor(async () =>
      expect(await lucky()).toHaveAttribute('aria-pressed', 'true'),
    )
    const naLista = () => screen.findByRole('list', { name: 'Faixas da lista' })
    expect(await naLista()).toHaveTextContent('Lucky')
    // O mesmo botão tira.
    await usuario.click(await lucky())
    await screen.findByText('Nenhuma faixa ainda')

    await usuario.click(within(painel).getByRole('button', { name: 'Pronto' }))
    expect(
      screen.queryByRole('region', { name: 'Adicionar músicas' }),
    ).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Adicionar músicas' }),
    ).toHaveFocus()
  })

  it('Esc fecha o painel e devolve o foco ao botão que o abriu', async () => {
    const { lista } = await registro.criarLista('Calmas', LUCKY)
    const usuario = abrirApp(`/listas/${lista.id}`)
    const botao = () =>
      screen.findByRole('button', { name: 'Adicionar músicas' })
    await usuario.click(await botao())
    const painel = await screen.findByRole('region', {
      name: 'Adicionar músicas',
    })
    await waitFor(() =>
      expect(within(painel).getByRole('searchbox')).toHaveFocus(),
    )
    // Com texto, o primeiro Esc só limpa a busca.
    await usuario.keyboard('radio{Escape}')
    expect(within(painel).getByRole('searchbox')).toHaveValue('')
    await usuario.keyboard('{Escape}')
    await waitFor(async () => expect(await botao()).toHaveFocus())
    expect(painel).not.toBeInTheDocument()
  })

  it('Cancelar fecha sem criar e devolve o foco', async () => {
    const usuario = abrirApp('/listas')
    const nova = () => screen.findByRole('button', { name: 'Nova lista' })
    await usuario.click(await nova())
    await usuario.type(
      screen.getByRole('textbox', { name: 'Nome da lista' }),
      'Calmas',
    )
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(async () => expect(await nova()).toHaveFocus())
    expect(await banco.listas.count()).toBe(0)
  })
})

describe('uma lista de discos (decisão 0065)', () => {
  const discos = [LUCKY, IDIOTEQUE, HYPERBALLAD].map((f) => f.retrato.album)
  const titulos = async () =>
    within(await screen.findByRole('list', { name: 'Discos da lista' }))
      .getAllByRole('link')
      .map((l) => l.getAttribute('href'))
  const enderecos = (...ordem: number[]) =>
    ordem.map((i) => `/album/${discos[i]!.albumId}`)

  it('muda a ordem, tira com Desfazer e copia', async () => {
    const { lista } = await registro.criarListaDeDiscos('Da vida')
    await registro.porDiscosNaLista(lista.id, discos)
    const usuario = abrirApp(`/listas/${lista.id}`)
    expect(await titulos()).toEqual(enderecos(0, 1, 2))
    expect(screen.getByText('3 discos')).toBeInTheDocument()

    const ultimo = discos[2]!.titulo
    const mudar = async (acao: string) => {
      await usuario.click(
        screen.getByRole('button', { name: `Mudar ${ultimo} de lugar` }),
      )
      await usuario.click(await screen.findByRole('menuitem', { name: acao }))
    }
    await mudar('Subir')
    await waitFor(async () =>
      expect(await titulos()).toEqual(enderecos(0, 2, 1)),
    )
    expect(screen.getByText(`${ultimo} agora é o 2º de 3.`)).toBeInTheDocument()
    await mudar('Subir')
    await waitFor(async () =>
      expect(await titulos()).toEqual(enderecos(2, 0, 1)),
    )

    await usuario.click(
      screen.getByRole('button', { name: `Tirar ${ultimo} da lista` }),
    )
    await waitFor(async () => expect(await titulos()).toEqual(enderecos(0, 1)))
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await waitFor(async () =>
      expect(await titulos()).toEqual(enderecos(2, 0, 1)),
    )

    await usuario.click(screen.getByRole('button', { name: 'Copiar' }))
    await screen.findByText('3 discos copiados.')
    expect(await navigator.clipboard.readText()).toBe(
      [2, 0, 1]
        .map((i) => `${discos[i]!.artista} — ${discos[i]!.titulo}`)
        .join('\n'),
    )
  })

  it('criada, abre com os discos da Biblioteca, e a busca os filtra', async () => {
    await registro.alternarFavorito(discos[0]!)
    await registro.alternarFavorito(discos[2]!)
    const usuario = abrirApp('/listas')
    await usuario.click(
      await screen.findByRole('button', { name: 'Nova lista' }),
    )
    await usuario.type(
      screen.getByRole('textbox', { name: 'Nome da lista' }),
      'Da vida',
    )
    await usuario.click(screen.getByRole('radio', { name: 'Discos' }))
    await usuario.click(
      screen.getByRole('button', { name: 'Criar e adicionar discos' }),
    )
    const painel = await screen.findByRole('region', {
      name: 'Adicionar discos',
    })
    const botoes = () =>
      within(painel).getAllByRole('button', { name: /na lista$/ })
    await waitFor(() => expect(botoes()).toHaveLength(2))
    await usuario.type(
      within(painel).getByRole('searchbox'),
      discos[2]!.artista,
    )
    await waitFor(() =>
      expect(botoes()[0]).toHaveAccessibleName(`${discos[2]!.titulo} na lista`),
    )
    await usuario.click(botoes()[0]!)
    await waitFor(async () =>
      expect((await banco.listas.toArray())[0]?.discos).toEqual([discos[2]]),
    )
  })
})

describe('a tela de uma lista (história 78)', () => {
  /** Uma lista com Lucky, Idioteque e Hyperballad, nessa ordem. */
  const comTres = async () => {
    const { lista } = await registro.criarLista('Calmas')
    for (const f of [LUCKY, IDIOTEQUE, HYPERBALLAD]) {
      await registro.porNaLista(lista.id, f)
      // A ordem é a hora da inclusão, em milissegundos.
      await new Promise((ok) => setTimeout(ok, 5))
    }
    return lista.id
  }
  const titulo = (name: string) =>
    screen.findByRole('heading', { level: 1, name })
  const faixas = async () =>
    within(await screen.findByRole('list', { name: 'Faixas da lista' }))
      .getAllByRole('listitem')
      .map(
        (li) =>
          // Antes do nome vem o lugar, que só se vê.
          /^\d*(\S+)/.exec(within(li).getByRole('link').textContent ?? '')?.[1],
      )
  const tirar = (nome: string) =>
    screen.findByRole('button', { name: `Tirar ${nome} da lista` })
  const desfazer = () => screen.findByRole('button', { name: 'Desfazer' })

  it('da aba à lista: as faixas na ordem de inclusão, com artista e disco', async () => {
    await comTres()
    const usuario = abrirApp('/listas')
    await usuario.click(await screen.findByRole('link', { name: /^Calmas/ }))
    await waitFor(async () => expect(await titulo('Calmas')).toHaveFocus())
    expect(await faixas()).toEqual(['Lucky', 'Idioteque', 'Hyperballad'])
    expect(screen.getByText('3 faixas')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /^Hyperballad/ })
    expect(link).toHaveTextContent('Björk · Post · 1995')
    expect(link.getAttribute('href')).toContain('faixa=gravacao-Hyperballad')
    expect(screen.getByRole('link', { name: 'Biblioteca' })).toHaveAttribute(
      'aria-current',
    )
    expect(
      screen.getByRole('button', { name: 'Voltar para Listas' }),
    ).toBeInTheDocument()
  })

  it('quem entra direto volta para Listas', async () => {
    abrirApp(`/listas/${await comTres()}`)
    expect(
      await screen.findByRole('link', { name: 'Voltar para Listas' }),
    ).toHaveAttribute('href', '/listas')
  })

  it('tirar uma faixa leva o foco à seguinte; Desfazer devolve ao lugar', async () => {
    const usuario = abrirApp(`/listas/${await comTres()}`)
    await usuario.click(await tirar('Idioteque'))
    await waitFor(async () =>
      expect(await faixas()).toEqual(['Lucky', 'Hyperballad']),
    )
    await waitFor(async () => expect(await tirar('Hyperballad')).toHaveFocus())
    await screen.findByText('Idioteque saiu da lista Calmas.')
    await usuario.click(await desfazer())
    await waitFor(async () =>
      expect(await faixas()).toEqual(['Lucky', 'Idioteque', 'Hyperballad']),
    )
  })

  it('a alça muda a ordem das faixas, e a que entra depois vai para o fim', async () => {
    const id = await comTres()
    const usuario = abrirApp(`/listas/${id}`)
    const mudar = async (titulo: string, acao: string) => {
      await usuario.click(
        await screen.findByRole('button', { name: `Mudar ${titulo} de lugar` }),
      )
      await usuario.click(await screen.findByRole('menuitem', { name: acao }))
    }
    await mudar('Hyperballad', 'Levar ao começo')
    await waitFor(async () =>
      expect(await faixas()).toEqual(['Hyperballad', 'Lucky', 'Idioteque']),
    )
    await screen.findByText('Hyperballad agora é a 1ª de 3.')
    // Uma faixa posta depois entra no fim.
    await registro.porNaLista(id, AIRBAG)
    await waitFor(async () =>
      expect(await faixas()).toEqual([
        'Hyperballad',
        'Lucky',
        'Idioteque',
        'Airbag',
      ]),
    )
  })

  it('sem faixas, diz como pôr a primeira e não oferece copiar', async () => {
    const { lista } = await registro.criarLista('Calmas', LUCKY)
    const usuario = abrirApp(`/listas/${lista.id}`)
    await usuario.click(await tirar('Lucky'))
    await screen.findByText('Nenhuma faixa ainda')
    expect(screen.queryByRole('button', { name: 'Copiar' })).toBeNull()
    await waitFor(async () => expect(await titulo('Calmas')).toHaveFocus())
  })

  it('renomear começa pelo nome atual e tem Desfazer', async () => {
    const usuario = abrirApp(`/listas/${await comTres()}`)
    const renomear = () =>
      screen.findByRole('button', { name: 'Renomear a lista' })
    await usuario.click(await renomear())
    const campo = screen.getByRole('textbox', { name: 'Nome da lista' })
    expect(campo).toHaveValue('Calmas')
    await usuario.clear(campo)
    await usuario.keyboard('{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dê um nome à lista.',
    )
    await usuario.type(campo, 'De noite{Enter}')
    expect(await titulo('De noite')).toBeInTheDocument()
    await waitFor(async () => expect(await renomear()).toHaveFocus())
    await usuario.click(await desfazer())
    expect(await titulo('Calmas')).toBeInTheDocument()
  })

  it('apagar volta para Listas; Desfazer traz a lista com as faixas', async () => {
    const id = await comTres()
    const usuario = abrirApp(`/listas/${id}`)
    const relogio = vi.spyOn(window, 'setTimeout')
    await usuario.click(
      await screen.findByRole('button', { name: 'Apagar lista' }),
    )
    await screen.findByText('Nenhuma lista ainda')
    expect(rotaAtual()).toBe('/listas')
    expect(await banco.itensLista.count()).toBe(0)
    await screen.findByText('Lista Calmas apagada.')
    // Perde-se mais do que num registro só: o Desfazer fica mais tempo.
    expect(relogio).toHaveBeenCalledWith(expect.any(Function), 10_000)
    await usuario.click(await desfazer())
    expect(
      await screen.findByRole('link', { name: /^Calmas/ }),
    ).toHaveTextContent('3 faixas')
  })

  it('copia as faixas na ordem da lista', async () => {
    const usuario = abrirApp(`/listas/${await comTres()}`)
    await usuario.click(await screen.findByRole('button', { name: 'Copiar' }))
    await screen.findByText('3 faixas copiadas.')
    expect(await navigator.clipboard.readText()).toBe(
      'Radiohead — Lucky\nRadiohead — Idioteque\nBjörk — Hyperballad',
    )
  })

  it('Ranking liga e desliga: a contagem diz, e a cópia leva os lugares', async () => {
    const usuario = abrirApp(`/listas/${await comTres()}`)
    const ranking = await screen.findByRole('button', { name: 'Ranking' })
    expect(ranking).toHaveAttribute('aria-pressed', 'false')
    await usuario.click(ranking)
    expect(await screen.findByText('Ranking · 3 faixas')).toBeInTheDocument()
    expect(ranking).toHaveAttribute('aria-pressed', 'true')
    await usuario.click(screen.getByRole('button', { name: 'Copiar' }))
    await screen.findByText('3 faixas copiadas.')
    expect(await navigator.clipboard.readText()).toBe(
      '1. Radiohead — Lucky\n2. Radiohead — Idioteque\n3. Björk — Hyperballad',
    )
    await usuario.click(ranking)
    expect(await screen.findByText('3 faixas')).toBeInTheDocument()
  })

  it('uma lista que não existe diz isso, com a volta para Listas', async () => {
    abrirApp('/listas/sumiu')
    expect(await titulo('Lista não encontrada')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar para Listas' }),
    ).toHaveAttribute('href', '/listas')
    // Na primeira tela, o foco fica onde o navegador o pôs.
    expect(document.body).toHaveFocus()
  })

  it('a lista que some da tela deixa o foco no título novo', async () => {
    const id = await comTres()
    const usuario = abrirApp('/listas')
    await usuario.click(await screen.findByRole('link', { name: /^Calmas/ }))
    await waitFor(async () => expect(await titulo('Calmas')).toHaveFocus())
    // Como se outra aba do navegador a apagasse.
    await registro.apagarLista(id)
    await waitFor(async () =>
      expect(await titulo('Lista não encontrada')).toHaveFocus(),
    )
  })

  it('de uma lista para outra, o campo de renomear não fica aberto', async () => {
    const a = await comTres()
    const { lista: b } = await registro.criarLista('Viagem')
    const usuario = abrirApp(`/listas/${a}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Renomear a lista' }),
    )
    irPara(`/listas/${b.id}`)
    expect(await titulo('Viagem')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Nome da lista' })).toBeNull()
  })
})
