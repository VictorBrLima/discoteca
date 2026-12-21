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
  // Um nome por teste: o Dexie guarda as consultas em memória por 3 s, pelo
  // nome do banco, mesmo depois de ele ser apagado.
  banco = new BancoDoUsuario(`teste-musicas-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
})
afterEach(async () => {
  vi.restoreAllMocks()
  await banco.delete()
})

function abrirApp(hash = '#/minhas-musicas') {
  // O userEvent põe uma área de transferência de teste no navegador.
  const usuario = userEvent.setup()
  window.location.hash = hash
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
    const usuario = abrirApp('#/')
    const link = () => screen.findByRole('link', { name: 'Minhas Músicas' })
    expect(await link()).not.toHaveAttribute('aria-current')
    await usuario.click(await link())
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Minhas Músicas' }),
    ).toBeInTheDocument()
    expect(await aba('Favoritas')).toHaveAttribute('aria-selected', 'true')
    expect(await link()).toHaveAttribute('aria-current')

    await usuario.click(await aba('Listas'))
    expect(window.location.hash).toBe('#/listas')
    expect(await link()).toHaveAttribute('aria-current')
  })

  it('#/listas abre na aba Listas; as setas trocam de aba e mantêm o foco', async () => {
    const usuario = abrirApp('#/listas')
    expect(await aba('Listas')).toHaveAttribute('aria-selected', 'true')
    ;(await aba('Listas')).focus()
    await usuario.keyboard('{ArrowLeft}')
    await waitFor(() => expect(window.location.hash).toBe('#/minhas-musicas'))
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
      '#/album/disco-OK Computer?edicao=edicao-OK+Computer&faixa=gravacao-Lucky',
    )
    expect(
      within(
        screen.getByRole('heading', { level: 2, name: 'Radiohead' }),
      ).getByRole('link'),
    ).toHaveAttribute('href', '#/artista/artista-Radiohead')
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
    abrirApp('#/listas')
    const painel = await screen.findByRole('tabpanel', { name: 'Listas' })
    await waitFor(() =>
      expect(
        within(painel)
          .getAllByRole('listitem')
          .map((li) => li.textContent),
      ).toEqual(['Abertura1 faixa', 'Calmas2 faixas', 'ViagemNenhuma faixa']),
    )
  })

  it('sem listas, diz como criar a primeira', async () => {
    abrirApp('#/listas')
    expect(await screen.findByText('Nenhuma lista ainda')).toBeInTheDocument()
  })
})
