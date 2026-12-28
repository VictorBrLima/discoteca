import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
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
const HOMOGENIC = disco('Björk', 'Homogenic', '1997-09-22')

let banco: BancoDoUsuario
let registro: Registro

beforeEach(() => {
  // Um nome por teste (CODING_STANDARDS.md, Testes).
  banco = new BancoDoUsuario(`teste-biblioteca-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
})
afterEach(async () => {
  vi.restoreAllMocks()
  await banco.delete()
})

function abrirApp(hash = '/biblioteca') {
  const usuario = userEvent.setup()
  irPara(hash)
  const { unmount } = render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
  return { usuario, unmount }
}

/**
 * OK Computer: Ouvido em 10/12, nota 5 e ♥. Kid A: Ouvido em 15/12, nota 3,5.
 * Post: Quero ouvir e ♥. Homogenic: Abandonado, com nota 0,5.
 */
async function guardarQuatroDiscos() {
  await registro.registrarEscuta(OK_COMPUTER, { data: '2026-12-10', nota: 5 })
  await registro.registrarEscuta(KID_A, { data: '2026-12-15', nota: 3.5 })
  await registro.alternarFavorito(OK_COMPUTER)
  await registro.definirSituacao(POST, 'quero-ouvir')
  await registro.alternarFavorito(POST)
  await registro.definirSituacao(HOMOGENIC, 'abandonado')
  await registro.darNota(HOMOGENIC, 0.5)
}

const discos = () => screen.findByRole('list', { name: 'Discos' })
const titulos = async () =>
  within(await discos())
    .getAllByRole('link')
    .map((link) => link.getAttribute('href')?.replace('/album/disco-', ''))
const mostra = (...esperados: string[]) =>
  waitFor(async () => expect(await titulos()).toEqual(esperados))
const filtro = (name: string) => screen.findByRole('button', { name })
const itemDe = async (titulo: string) => {
  const link = within(await discos()).getByRole('link', {
    name: new RegExp(`^${titulo}`),
  })
  return within(link.closest('li')!)
}

describe('chegar à Biblioteca', () => {
  it('o topo leva à Biblioteca e marca o link', async () => {
    const { usuario } = abrirApp('/')
    const link = () => screen.findByRole('link', { name: 'Biblioteca' })
    expect(await link()).not.toHaveAttribute('aria-current')
    await usuario.click(await link())
    const titulo = await screen.findByRole('heading', {
      level: 1,
      name: 'Biblioteca',
    })
    await waitFor(() => expect(titulo).toHaveFocus())
    expect(await link()).toHaveAttribute('aria-current', 'page')
    expect(document.title).toBe('Biblioteca · Discoteca')
  })

  it('vazia, diz como começar e leva à busca, sem filtros', async () => {
    const { usuario } = abrirApp()
    expect(
      await screen.findByRole('heading', { name: 'Nenhum disco ainda' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Situação' }),
    ).not.toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Buscar um artista' }),
    )
    expect(screen.getByRole('combobox')).toHaveFocus()
  })
})

describe('os discos (história 73)', () => {
  beforeEach(guardarQuatroDiscos)

  it('cada disco mostra a situação, Sua nota e o ♥, também na lista', async () => {
    const { usuario } = abrirApp()
    const conferir = async () => {
      const ok = await itemDe('OK Computer')
      expect(ok.getByRole('link')).toHaveTextContent('Radiohead · 1997')
      expect(ok.getByText('Ouvido')).toBeInTheDocument()
      expect(
        ok.getByRole('img', { name: '5 de 5 estrelas' }),
      ).toBeInTheDocument()
      expect(ok.getByRole('img', { name: 'Favorito' })).toBeInTheDocument()

      const homogenic = await itemDe('Homogenic')
      expect(homogenic.getByText('Abandonado')).toBeInTheDocument()
      // A menor nota.
      expect(
        homogenic.getByRole('img', { name: '0,5 de 5 estrelas' }),
      ).toBeInTheDocument()
      expect(
        homogenic.queryByRole('img', { name: 'Favorito' }),
      ).not.toBeInTheDocument()

      const post = await itemDe('Post')
      expect(post.queryByRole('img', { name: /estrelas|Sem nota/ })).toBeNull()
    }
    await conferir()
    await usuario.click(await filtro('Lista'))
    await waitFor(async () =>
      expect(await filtro('Lista')).toHaveAttribute('aria-pressed', 'true'),
    )
    await conferir()
  })

  it('tocar no disco abre o Álbum, e a tela não edita', async () => {
    abrirApp()
    const ok = await itemDe('OK Computer')
    expect(ok.getByRole('link')).toHaveAttribute(
      'href',
      '/album/disco-OK Computer',
    )
    expect(ok.queryByRole('button')).not.toBeInTheDocument()
  })

  it('a escolha entre grade e lista fica guardada', async () => {
    const primeira = abrirApp()
    expect(await filtro('Grade')).toHaveAttribute('aria-pressed', 'true')
    await primeira.usuario.click(await filtro('Lista'))
    await waitFor(async () =>
      expect(await filtro('Lista')).toHaveAttribute('aria-pressed', 'true'),
    )
    expect(await filtro('Grade')).toHaveAttribute('aria-pressed', 'false')
    primeira.unmount()

    abrirApp()
    expect(await filtro('Lista')).toHaveAttribute('aria-pressed', 'true')
  })

  it('se a escolha não puder ser guardada, avisa em português', async () => {
    const { usuario } = abrirApp()
    const lista = await filtro('Lista')
    vi.spyOn(banco.configuracoes, 'put').mockRejectedValue(
      new Error('QuotaExceededError'),
    )
    await usuario.click(lista)
    expect(
      await screen.findByText('Não deu para guardar a escolha. Tente de novo.'),
    ).toBeInTheDocument()
    expect(await filtro('Grade')).toHaveAttribute('aria-pressed', 'true')
  })

  it('muda sozinha quando o registro muda', async () => {
    abrirApp()
    await mostra('Kid A', 'OK Computer', 'Post', 'Homogenic')
    await registro.definirSituacao(POST, 'ouvindo')
    await waitFor(async () =>
      expect((await itemDe('Post')).getByText('Ouvindo')).toBeInTheDocument(),
    )
  })
})

describe('filtros com a contagem (história 74)', () => {
  beforeEach(guardarQuatroDiscos)

  it('uma situação de cada vez, e tocar na marcada volta a Todos', async () => {
    const { usuario } = abrirApp()
    expect(await filtro('Todos, 4')).toHaveAttribute('aria-pressed', 'true')
    for (const nome of [
      'Quero ouvir, 1',
      'Ouvindo, 0',
      'Ouvido, 2',
      'Abandonado, 1',
      'Favoritos, 2',
    ])
      expect(await filtro(nome)).toHaveAttribute('aria-pressed', 'false')

    await usuario.click(await filtro('Ouvido, 2'))
    await mostra('Kid A', 'OK Computer')
    expect(screen.getByText('2 discos')).toBeInTheDocument()
    await usuario.click(await filtro('Abandonado, 1'))
    await mostra('Homogenic')
    expect(await filtro('Ouvido, 2')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('1 disco')).toBeInTheDocument()

    await usuario.click(await filtro('Abandonado, 1'))
    await mostra('Kid A', 'OK Computer', 'Post', 'Homogenic')
    expect(await filtro('Todos, 4')).toHaveAttribute('aria-pressed', 'true')
  })

  it('o ♥ combina com a situação, e as contagens acompanham', async () => {
    const { usuario } = abrirApp()
    await usuario.click(await filtro('Favoritos, 2'))
    await mostra('OK Computer', 'Post')
    await usuario.click(await filtro('Ouvido, 1'))
    await mostra('OK Computer')
    expect(await filtro('Todos, 2')).toBeInTheDocument()
    expect(await filtro('Abandonado, 0')).toBeInTheDocument()
  })

  it('sem nenhum disco no filtro, diz isso e volta a todos', async () => {
    const { usuario } = abrirApp()
    await usuario.click(await filtro('Ouvindo, 0'))
    expect(
      await screen.findByRole('heading', { name: 'Nenhum disco neste filtro' }),
    ).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Ver todos os discos' }),
    )
    await mostra('Kid A', 'OK Computer', 'Post', 'Homogenic')
    // O botão sumiu com a mensagem: o foco não pode se perder.
    await waitFor(async () => expect(await filtro('Todos, 4')).toHaveFocus())
  })
})

describe('a ordem (história 75)', () => {
  beforeEach(guardarQuatroDiscos)

  it('última escuta no começo; depois nota, artista e ano', async () => {
    const { usuario } = abrirApp()
    const ordem = await screen.findByRole('combobox', { name: 'Ordenar por' })
    expect(ordem).toHaveDisplayValue('Última escuta')
    await mostra('Kid A', 'OK Computer', 'Post', 'Homogenic')
    await usuario.selectOptions(ordem, 'Sua nota')
    await mostra('OK Computer', 'Kid A', 'Homogenic', 'Post')
    await usuario.selectOptions(ordem, 'Artista')
    await mostra('Post', 'Homogenic', 'OK Computer', 'Kid A')
    await usuario.selectOptions(ordem, 'Ano de lançamento')
    await mostra('Post', 'OK Computer', 'Homogenic', 'Kid A')
  })
})

describe('os filtros e a ordem no endereço (decisão 0026)', () => {
  beforeEach(guardarQuatroDiscos)

  it('o endereço abre a tela filtrada, e o Voltar do Álbum a devolve', async () => {
    const { usuario } = abrirApp()
    await usuario.click(await filtro('Ouvido, 2'))
    await usuario.selectOptions(
      await screen.findByRole('combobox', { name: 'Ordenar por' }),
      'Sua nota',
    )
    await mostra('OK Computer', 'Kid A')
    expect(rotaAtual()).toBe('/biblioteca?situacao=ouvido&ordem=nota')

    await usuario.click((await itemDe('Kid A')).getByRole('link'))
    await usuario.click(
      await screen.findByRole('button', { name: 'Voltar para Biblioteca' }),
    )
    await mostra('OK Computer', 'Kid A')
    expect(await filtro('Ouvido, 2')).toHaveAttribute('aria-pressed', 'true')
  })

  it('filtrar não tira o foco do filtro nem cria passos no Voltar', async () => {
    const { usuario } = abrirApp('/')
    await usuario.click(await screen.findByRole('link', { name: 'Biblioteca' }))
    const passos = window.history.length
    await usuario.click(await filtro('Favoritos, 2'))
    await mostra('OK Computer', 'Post')
    expect(await filtro('Favoritos, 2')).toHaveFocus()
    expect(window.history.length).toBe(passos)
    expect(rotaAtual()).toBe('/biblioteca?favoritos=sim')
  })

  it('valores desconhecidos no endereço são ignorados', async () => {
    abrirApp('/biblioteca?situacao=toString&ordem=constructor')
    await mostra('Kid A', 'OK Computer', 'Post', 'Homogenic')
    expect(await filtro('Todos, 4')).toHaveAttribute('aria-pressed', 'true')
  })
})
