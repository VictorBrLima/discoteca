import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import { irPara } from '../endereco'
import { contaFalsa } from './contaFalsa'

let banco: BancoDoUsuario

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-apresentacao-${crypto.randomUUID()}`)
})

afterEach(async () => {
  cleanup()
  localStorage.clear()
  await banco.delete()
})

async function abrir() {
  irPara('/')
  const roteador = criarRoteador()
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={roteador}
      banco={banco}
      conta={contaFalsa().servico}
    />,
  )
  await screen.findByRole('heading', {
    level: 1,
    name: 'Disco por disco, do primeiro ao último',
  })
  return { usuario: userEvent.setup(), roteador }
}

const estrela = (nota: number) =>
  document.querySelector<HTMLElement>(`#cena-do-disco [data-valor="${nota}"]`)!
const abertura = () => document.getElementById('abre')!

describe('Início sem conta (decisão 0069)', () => {
  it('Escolher um artista abre a busca com sugestões, e uma delas leva ao artista', async () => {
    const { usuario, roteador } = await abrir()
    expect(screen.queryByRole('listbox')).toBeNull()

    await usuario.click(
      screen.getAllByRole('button', { name: 'Escolher um artista' })[0],
    )
    const sugestoes = within(screen.getByRole('listbox', { name: 'Sugestões' }))
    expect(
      within(sugestoes.getByRole('group', { name: 'Artistas' }))
        .getAllByRole('option')
        .map((o) => o.getAttribute('aria-label')),
    ).toEqual([
      'Radiohead, Rock alternativo, Reino Unido',
      'Milton Nascimento, MPB, Brasil',
      'Gal Costa, MPB e Tropicália, Brasil',
      'Nirvana, Grunge, Estados Unidos',
    ])

    // Sem escolher, Enter não abre nada; a seta escolhe a primeira.
    await usuario.keyboard('{Enter}')
    expect(roteador.state.location.pathname).toBe('/')
    await usuario.keyboard('{ArrowDown}{Enter}')
    await waitFor(() =>
      expect(roteador.state.location.pathname).toBe(
        '/artista/a74b1b7f-71a5-4011-9441-d0b5e4122711',
      ),
    )
  })

  it('na abertura só Escolher um artista é amarelo; quando ele sai da tela, o Criar conta do topo passa a ser', async () => {
    const vigias: { alvo?: Element; avisar: (aVista: boolean) => void }[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        vigia: (typeof vigias)[number]
        constructor(aoMudar: IntersectionObserverCallback) {
          this.vigia = {
            avisar: (isIntersecting) =>
              aoMudar(
                [{ isIntersecting } as IntersectionObserverEntry],
                this as unknown as IntersectionObserver,
              ),
          }
          vigias.push(this.vigia)
        }
        observe(alvo: Element) {
          this.vigia.alvo = alvo
        }
        unobserve() {}
        disconnect() {}
      },
    )
    try {
      await abrir()
      const escolher = screen.getAllByRole('button', {
        name: 'Escolher um artista',
      })[0]
      const criar = screen.getByRole('button', { name: 'Criar conta' })
      // O efeito que liga o observador pode vir depois do primeiro desenho.
      const vigia = await waitFor(() => {
        const achado = vigias.find((v) => v.alvo === escolher)
        expect(achado).toBeDefined()
        return achado!
      })
      expect(escolher).toHaveClass('bg-primario')
      expect(criar).not.toHaveClass('bg-primario')
      act(() => vigia.avisar(false))
      expect(criar).toHaveClass('bg-primario')
      act(() => vigia.avisar(true))
      expect(criar).not.toHaveClass('bg-primario')
    } finally {
      cleanup()
      vi.unstubAllGlobals()
    }
  })

  it('sem a capa da abertura, ficam as iniciais, e não o ícone de imagem quebrada (F1)', async () => {
    await abrir()
    const disco = document.querySelector('.toca .lp')!
    expect(disco.querySelectorAll('image')).toHaveLength(2)
    fireEvent.error(disco.querySelector('image')!)
    expect(disco.querySelectorAll('image')).toHaveLength(0)
    expect(disco.querySelector('.estojo text')).toHaveTextContent('M')
  })

  it('Esc fecha a busca e devolve o foco a quem a abriu', async () => {
    const { usuario } = await abrir()
    const botao = screen.getAllByRole('button', {
      name: 'Escolher um artista',
    })[0]
    await usuario.click(botao)
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(botao).toHaveFocus())
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('pelo teclado, o Fechar da busca é alcançado e a fecha', async () => {
    const { usuario } = await abrir()
    const botao = screen.getByRole('button', { name: 'Buscar' })
    await usuario.click(botao)
    await usuario.tab()
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await usuario.keyboard('{Enter}')
    expect(botao).toHaveFocus()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Entrar e Criar conta abrem o login do app', async () => {
    const { usuario } = await abrir()
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(
      screen.getByRole('dialog', { name: 'Entrar ou criar a conta' }),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Agora não' }))
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(
      screen.getByRole('dialog', {
        name: 'Crie a conta para começar o seu diário',
      }),
    ).toBeInTheDocument()
  })

  it('a nota e a resenha experimentadas aparecem adiante, e nada é guardado', async () => {
    const { usuario } = await abrir()
    expect(within(abertura()).getByText('Você (exemplo)')).toBeInTheDocument()

    await usuario.click(estrela(3.5))
    expect(within(abertura()).queryByText('Você (exemplo)')).toBeNull()
    expect(within(abertura()).getAllByText('3,5')).toHaveLength(2)

    await usuario.type(
      screen.getByRole('textbox', { name: /Uma frase ou uma página inteira/ }),
      'Chuva no vidro.',
    )
    expect(
      within(abertura()).getByText('“Chuva no vidro.”'),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(
      screen.getByRole('button', { name: 'Tirar da comunidade' }),
    ).toBeInTheDocument()
    const guardados = await Promise.all(banco.tables.map((t) => t.count()))
    expect(guardados.every((quantos) => quantos === 0)).toBe(true)
  })

  it('na estante, a seta tira o disco seguinte, e o link abre a trilha mostrada', async () => {
    const { usuario } = await abrir()
    const trilhas = within(document.getElementById('trilhas')!)
    await usuario.click(
      trilhas.getByRole('button', { name: /^Rock alternativo, \d+ discos$/ }),
    )
    const primeiro = trilhas.getByRole('button', {
      name: 'Murmur, R.E.M., 1983',
    })
    expect(primeiro).toHaveAttribute('aria-pressed', 'true')
    await usuario.click(primeiro)
    await usuario.keyboard('{ArrowRight}')
    const segundo = trilhas.getByRole('button', {
      name: 'Let It Be, The Replacements, 1984',
    })
    expect(segundo).toHaveFocus()
    expect(segundo).toHaveAttribute('aria-pressed', 'true')
    expect(
      trilhas.getByRole('heading', { level: 3, name: 'Let It Be' }),
    ).toBeInTheDocument()
    expect(
      trilhas.getByRole('link', { name: 'Começar esta trilha' }),
    ).toHaveAttribute('href', '/trilhas/rock-alternativo')
  })

  it('o menu do celular fecha pelo mesmo botão e com Esc', async () => {
    const { usuario } = await abrir()
    const botao = screen.getByRole('button', { name: 'Menu' })
    const menu = () => screen.queryByRole('navigation', { name: 'Menu' })
    await usuario.click(botao)
    expect(menu()).toBeInTheDocument()
    await usuario.click(botao)
    expect(menu()).toBeNull()
    await usuario.click(botao)
    await usuario.keyboard('{Escape}')
    expect(menu()).toBeNull()
    expect(botao).toHaveFocus()
  })

  it('o topo e o menu levam às telas do catálogo, com o nome delas (F9)', async () => {
    const { usuario, roteador } = await abrir()
    await usuario.click(screen.getByRole('button', { name: 'Menu' }))
    for (const nome of ['Principal', 'Menu'])
      expect(
        within(screen.getByRole('navigation', { name: nome }))
          .getAllByRole('link')
          .map((link) => [link.textContent, link.getAttribute('href')]),
      ).toEqual([
        ['Explorar', '/explorar'],
        ['Trilhas', '/trilhas'],
        ['Novidades', '/novidades'],
      ])
    await usuario.click(
      within(screen.getByRole('navigation', { name: 'Principal' })).getByRole(
        'link',
        { name: 'Trilhas' },
      ),
    )
    await screen.findByRole('heading', { level: 1, name: /Trilhas/ })
    expect(roteador.state.location.pathname).toBe('/trilhas')
  })

  it('de volta ao Início, o foco vai ao título da página', async () => {
    const { roteador } = await abrir()
    await act(() => roteador.navigate('/privacidade'))
    await screen.findByRole('heading', { level: 1, name: 'Privacidade' })
    await act(() => roteador.navigate('/'))
    await waitFor(() =>
      expect(document.getElementById('inicio-titulo')).toHaveFocus(),
    )
  })

  it('fica no escuro mesmo com o tema claro escolhido, que volta ao sair', async () => {
    localStorage.setItem('discoteca-tema', 'claro')
    const { usuario } = await abrir()
    const tema = () => document.documentElement.dataset.tema
    expect(tema()).toBe('escuro')
    await usuario.click(screen.getByRole('link', { name: 'Privacidade' }))
    await screen.findByRole('heading', { level: 1, name: 'Privacidade' })
    expect(tema()).toBe('claro')
  })
})
