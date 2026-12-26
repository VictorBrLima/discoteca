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

describe('chegar a Minhas Músicas (decisão 0025)', () => {
  it('o topo leva às Favoritas, e o link fica marcado nas duas abas', async () => {
    const usuario = abrirApp('/')
    const link = () => screen.findByRole('link', { name: 'Minhas Músicas' })
    expect(await link()).not.toHaveAttribute('aria-current')
    await usuario.click(await link())
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Minhas Músicas' }),
    ).toBeInTheDocument()
    expect(await aba('Favoritas')).toHaveAttribute('aria-selected', 'true')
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
    await waitFor(async () => expect(await aba('Favoritas')).toHaveFocus())
    expect(await aba('Favoritas')).toHaveAttribute('aria-selected', 'true')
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
        screen.getByRole('heading', { level: 1, name: 'Minhas Músicas' }),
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
      ).toEqual(['Abertura1 faixa', 'Calmas2 faixas', 'ViagemNenhuma faixa']),
    )
    expect(
      within(painel).getByRole('link', { name: /^Calmas/ }),
    ).toHaveAttribute('href', `/listas/${lista.id}`)
  })

  it('sem listas, diz como criar a primeira', async () => {
    abrirApp('/listas')
    expect(
      await screen.findByText(
        /^Crie uma aqui ou toque no \+ ao lado de uma faixa/,
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Nova lista de músicas' }),
    ).toBeInTheDocument()
  })

  it('Nova lista cria uma lista vazia, devolve o foco, e Desfazer a tira', async () => {
    const usuario = abrirApp('/listas')
    const nova = () =>
      screen.findByRole('button', { name: 'Nova lista de músicas' })
    await usuario.click(await nova())
    const campo = screen.getByRole('textbox', { name: 'Nome da lista' })
    await waitFor(() => expect(campo).toHaveFocus())
    await usuario.keyboard('{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dê um nome à lista.',
    )
    // A mensagem fica junto do campo, antes dele e dos botões.
    expect(
      screen.getByRole('alert').compareDocumentPosition(campo) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    await usuario.type(campo, 'Calmas{Enter}')
    await screen.findByRole('link', { name: /^Calmas/ })
    await waitFor(async () => expect(await nova()).toHaveFocus())

    await screen.findByText('Lista Calmas criada.')
    await usuario.click(await screen.findByRole('button', { name: 'Desfazer' }))
    await screen.findByText(
      /^Crie uma aqui ou toque no \+ ao lado de uma faixa/,
    )
  })

  it('Cancelar e Esc fecham o campo sem criar', async () => {
    const usuario = abrirApp('/listas')
    const nova = () =>
      screen.findByRole('button', { name: 'Nova lista de músicas' })
    for (const sair of ['Cancelar', 'Esc']) {
      await usuario.click(await nova())
      await usuario.type(
        screen.getByRole('textbox', { name: 'Nome da lista' }),
        'Calmas',
      )
      if (sair === 'Esc') await usuario.keyboard('{Escape}')
      else await usuario.click(screen.getByRole('button', { name: sair }))
      await waitFor(async () => expect(await nova()).toHaveFocus())
    }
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
    const subir = screen.getByRole('button', { name: `Subir ${ultimo}` })
    await usuario.click(subir)
    await waitFor(async () =>
      expect(await titulos()).toEqual(enderecos(0, 2, 1)),
    )
    expect(screen.getByText(`${ultimo} agora é o 2º de 3.`)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: `Subir ${ultimo}` }))
    await waitFor(async () =>
      expect(await titulos()).toEqual(enderecos(2, 0, 1)),
    )
    // Na ponta, o botão fica e não faz nada.
    await usuario.click(screen.getByRole('button', { name: `Subir ${ultimo}` }))
    expect(await titulos()).toEqual(enderecos(2, 0, 1))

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

  it('Pôr discos traz os da Biblioteca, com filtro', async () => {
    await registro.alternarFavorito(discos[0]!)
    await registro.alternarFavorito(discos[2]!)
    const { lista } = await registro.criarListaDeDiscos('Da vida')
    const usuario = abrirApp(`/listas/${lista.id}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Pôr discos' }),
    )
    const dialogo = await screen.findByRole('dialog', {
      name: 'Pôr discos em Da vida',
    })
    await waitFor(() =>
      expect(within(dialogo).getAllByRole('checkbox')).toHaveLength(2),
    )
    await usuario.type(
      within(dialogo).getByLabelText('Discos da sua Biblioteca'),
      discos[2]!.artista,
    )
    await usuario.click(within(dialogo).getByRole('checkbox'))
    await waitFor(async () =>
      expect((await banco.listas.get(lista.id))?.discos).toEqual([discos[2]]),
    )
  })

  it('aparece no grupo De discos', async () => {
    const usuario = abrirApp('/listas')
    await usuario.click(
      await screen.findByRole('button', { name: 'Nova lista de discos' }),
    )
    await usuario.type(
      screen.getByRole('textbox', { name: 'Nome da lista' }),
      'Da vida{Enter}',
    )
    const grupo = await screen.findByRole('list', { name: 'De discos' })
    expect(
      within(grupo).getByRole('link', { name: /^Da vida/ }),
    ).toHaveTextContent('Nenhum disco')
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
      .map((li) => /^\S+/.exec(li.textContent ?? '')?.[0])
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
    expect(
      screen.getByRole('link', { name: 'Minhas Músicas' }),
    ).toHaveAttribute('aria-current')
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
    const renomear = () => screen.findByRole('button', { name: 'Renomear' })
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
    await screen.findByText(
      /^Crie uma aqui ou toque no \+ ao lado de uma faixa/,
    )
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
    await usuario.click(await screen.findByRole('button', { name: 'Renomear' }))
    irPara(`/listas/${b.id}`)
    expect(await titulo('Viagem')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Nome da lista' })).toBeNull()
  })
})
