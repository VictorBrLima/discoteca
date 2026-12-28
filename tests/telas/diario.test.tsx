import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { inicioSemNovidades } from '../msw/inicio'
import { servidor } from '../msw/servidor'
import { irPara, rotaAtual } from '../endereco'

const disco = (albumId: string, titulo: string, ano: number) => ({
  albumId,
  titulo,
  artista: 'Radiohead',
  artistaId: 'rh',
  ano,
})
const OK = disco('ok', 'OK Computer', 1997)
const KID = disco('kid', 'Kid A', 2000)

let banco: BancoDoUsuario
let registro: Registro
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-diario-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
})
afterEach(async () => {
  await banco.delete()
})

function abrirApp(hash = '/diario') {
  irPara(hash)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
  return userEvent.setup()
}
const mes = (name: string) => screen.findByRole('region', { name })
const titulos = () =>
  screen
    .getAllByRole('link', { name: /^(OK Computer|Kid A)$/ })
    .map((l) => l.textContent)

async function tresEscutas() {
  await registro.registrarEscuta(OK, { data: '2025-03-02', nota: 4 })
  await registro.registrarEscuta(KID, {
    data: '2026-11-30',
    resenha: 'Frio e bonito.',
  })
  await registro.registrarEscuta(OK, { data: '2026-12-10', nota: 4.5 })
}

describe('Diário (histórias 81 a 83, decisão 0030)', () => {
  it('um disco já conhecido fica de fora, e a escuta com dia é reescuta', async () => {
    await registro.registrarConhecidos([{ retrato: OK }, { retrato: KID }])
    await registro.registrarEscuta(OK, { data: '2026-12-10' })
    abrirApp()
    const dezembro = await mes('dezembro de 2026')
    expect(dezembro).toHaveTextContent('Reescuta')
    expect(titulos()).toEqual(['OK Computer'])
    expect(
      screen.getByText(/^1 disco que você já conhecia fica de fora/),
    ).toBeInTheDocument()
  })

  it('sem escutas, diz o que falta', async () => {
    abrirApp()
    expect(await screen.findByText('Nenhuma escuta ainda')).toBeInTheDocument()
  })

  it('por mês, da mais recente à mais antiga, com nota e resenha', async () => {
    await tresEscutas()
    abrirApp()
    const dezembro = await mes('dezembro de 2026')
    expect(titulos()).toEqual(['OK Computer', 'Kid A', 'OK Computer'])
    expect(
      within(dezembro).getByRole('img', { name: '4,5 de 5 estrelas' }),
    ).toBeInTheDocument()
    expect(within(dezembro).getByText('Reescuta')).toBeInTheDocument()
    const novembro = await mes('novembro de 2026')
    expect(within(novembro).getByText('Frio e bonito.')).toBeInTheDocument()
    expect(within(novembro).getByText('Sem nota')).toBeInTheDocument()
    expect(
      within(dezembro).getByRole('link', { name: 'OK Computer' }),
    ).toHaveAttribute('href', '/album/ok')
  })

  it('o ano filtra a lista e as notas, e fica no endereço', async () => {
    await tresEscutas()
    const usuario = abrirApp()
    await usuario.click(await screen.findByRole('button', { name: '2025, 1' }))
    expect(rotaAtual()).toBe('/diario?ano=2025')
    expect(titulos()).toEqual(['OK Computer'])
    const notas = await mes('Suas notas em 2025')
    expect(notas).toHaveTextContent('Média 4,0')
    expect(within(notas).getAllByRole('listitem')).toHaveLength(10)
    expect(notas).toHaveTextContent('4 de 5 estrelas: 1 escuta')
    expect(notas).toHaveTextContent('4,5 de 5 estrelas: 0 escutas')
  })

  it('um ano sem escuta no endereço mostra todas', async () => {
    await tresEscutas()
    abrirApp('/diario?ano=1999')
    expect(
      await screen.findByRole('button', { name: 'Todos, 3' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('excluir a última escuta do disco devolve a situação guardada', async () => {
    await registro.definirSituacao(KID, 'ouvindo')
    await tresEscutas()
    const usuario = abrirApp()
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Editar a escuta de Kid A, 30 nov 2026',
      }),
    )
    const dialogo = await screen.findByRole('dialog')
    await usuario.click(
      within(dialogo).getByRole('button', { name: /Excluir/ }),
    )
    await waitFor(() =>
      expect(titulos()).toEqual(['OK Computer', 'OK Computer']),
    )
    expect((await banco.biblioteca.get('kid'))?.situacao).toBe('ouvindo')
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Diário' }),
      ).toHaveFocus(),
    )
  })
})

describe('Lembrete de backup no Início (história 84)', () => {
  const lembrete = () =>
    screen.findByRole('complementary', { name: 'Lembrete de backup' })
  beforeEach(async () => {
    servidor.use(...inicioSemNovidades)
    const antigo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000)
    await criarRegistro(banco, {
      persistir: undefined,
      agora: () => antigo,
    }).registrarEscuta(OK, { data: '2026-01-01' })
  })

  it('Depois adia, e a faixa some', async () => {
    const usuario = abrirApp('/')
    await usuario.click(
      within(await lembrete()).getByRole('button', { name: 'Depois' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('complementary', { name: 'Lembrete de backup' }),
      ).not.toBeInTheDocument(),
    )
    expect(await banco.configuracoes.get('lembreteAdiadoAte')).toBeDefined()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })
})
