import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo, type Ambiente } from '../../src/ambiente'
import { criarRoteador } from '../../src/rotas'

const prd = ambienteDoModo('production')
const qa = ambienteDoModo('qa')

// Abrir o app num endereço é o mesmo que digitá-lo ou recarregar a página:
// o roteador nasce lendo o que vem depois do # na URL.
function abrirApp(hash: string, ambiente: Ambiente = prd) {
  window.location.hash = hash
  return render(<App ambiente={ambiente} roteador={criarRoteador()} />)
}

describe('rotas com #', () => {
  it('#/ abre o Início', async () => {
    abrirApp('#/')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
  })

  it('um endereço desconhecido mostra uma mensagem em português com link para o Início', async () => {
    const usuario = userEvent.setup()
    abrirApp('#/endereco-que-nao-existe')

    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('link', { name: 'Voltar ao Início' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Disco por disco' }),
    ).toBeInTheDocument()
    expect(window.location.hash).toBe('#/')
  })

  it('ao trocar de tela, o foco vai para o título da tela nova', async () => {
    const usuario = userEvent.setup()
    abrirApp('#/endereco-que-nao-existe')

    await usuario.click(
      await screen.findByRole('link', { name: 'Voltar ao Início' }),
    )

    const titulo = await screen.findByRole('heading', {
      level: 1,
      name: 'Disco por disco',
    })
    await waitFor(() => expect(titulo).toHaveFocus())
  })

  it('recarregar a página mantém a tela do endereço com # (história 91)', async () => {
    const antes = abrirApp('#/endereco-que-nao-existe')
    await screen.findByRole('heading', { name: 'Página não encontrada' })
    antes.unmount()

    // Recarregar: o app nasce de novo, com a mesma URL.
    render(<App ambiente={prd} roteador={criarRoteador()} />)

    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()
  })
})

describe('faixa QA', () => {
  it('aparece no ambiente de QA', async () => {
    abrirApp('#/', qa)

    expect(await screen.findByText(/ambiente de testes/i)).toBeInTheDocument()
  })

  it('não aparece no PRD', async () => {
    abrirApp('#/', prd)

    await screen.findByRole('heading', { level: 1, name: 'Disco por disco' })
    expect(screen.queryByText(/ambiente de testes/i)).not.toBeInTheDocument()
  })
})
