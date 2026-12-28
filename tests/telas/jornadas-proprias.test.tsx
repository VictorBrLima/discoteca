import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import { criarRegistro, type Registro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { irPara, rotaAtual } from '../endereco'
import { servidor } from '../msw/servidor'

const disco = (
  artista: string,
  titulo: string,
  data: string,
): RetratoDeAlbum => ({
  albumId: `disco-${titulo.replace(/\W/g, '')}`,
  titulo,
  artista,
  artistaId: `artista-${artista}`,
  ano: Number(data.slice(0, 4)),
  data,
})
const OK = disco('Radiohead', 'OK Computer', '1997-05-21')
const KID_A = disco('Radiohead', 'Kid A', '2000-10-02')
const POST = disco('Björk', 'Post', '1995-06-13')

let banco: BancoDoUsuario
let registro: Registro

beforeEach(async () => {
  banco = new BancoDoUsuario(`teste-proprias-${crypto.randomUUID()}`)
  registro = criarRegistro(banco, { persistir: undefined })
  for (const d of [OK, KID_A, POST])
    await registro.definirSituacao(d, 'quero-ouvir')
  // As telas em volta pedem coisas que não importam aqui.
  servidor.use(
    http.all(/^https:\/\//, () => new HttpResponse(null, { status: 404 })),
  )
})
afterEach(async () => {
  await banco.delete()
})

function abrir(rota: string) {
  const usuario = userEvent.setup()
  irPara(rota)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
    />,
  )
  return usuario
}
const botao = (name: string | RegExp) => screen.findByRole('button', { name })
const naOrdem = async () =>
  within(await screen.findByRole('list', { name: 'Ordem dos discos' }))
    .getAllByRole('button', { name: /^Mover/ })
    .map((b) => b.getAttribute('aria-label')!.replace('Mover ', ''))
const guardar = (ordem: 'propria' | 'lancamento' = 'propria') =>
  registro.guardarJornadaPropria({
    nome: 'Para começar',
    discos: [KID_A, { ...POST, motivo: 'A porta de entrada.' }, OK],
    ordem,
    montada: true,
    fraseDaOrdem: 'do mais novo ao mais antigo',
  })

describe('criar uma jornada (decisão 0089)', () => {
  it('em três passos, na ordem de lançamento, e ela abre na página dela', async () => {
    const usuario = abrir('/jornadas/nova')
    await usuario.type(
      await screen.findByLabelText('Nome da jornada'),
      'Anos 90',
    )
    await usuario.click(await botao('Continuar'))
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Quais discos entram?' }),
      ).toHaveFocus(),
    )
    for (const nome of ['OK Computer', 'Kid A', 'Post'])
      await usuario.click(await botao(`${nome} na jornada`))
    expect(await screen.findByText('3 discos escolhidos')).toBeVisible()
    await usuario.click(await botao('Continuar'))
    expect(await naOrdem()).toEqual(['Post', 'OK Computer', 'Kid A'])
    await usuario.click(await botao('Guardar jornada'))

    expect(
      await screen.findByRole('heading', { name: 'Anos 90', level: 1 }),
    ).toBeVisible()
    expect(screen.getByText('Ordem de lançamento')).toBeVisible()
    const [jornada] = await banco.jornadasProprias.toArray()
    expect(rotaAtual()).toBe(`/jornadas/${jornada.id}`)
    expect(jornada).toMatchObject({ ordem: 'lancamento' })
  })

  it('sem nome, volta ao passo do nome e diz o que falta', async () => {
    const usuario = abrir('/jornadas/nova')
    await usuario.click(await botao('3. Ordem'))
    await usuario.click(await botao('Guardar jornada'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dê um nome à jornada.',
    )
    expect(screen.getByLabelText('Nome da jornada')).toBeVisible()
    expect(await banco.jornadasProprias.count()).toBe(0)
  })

  it('sair no meio pergunta, e Continuar aqui mantém o que foi escrito', async () => {
    const usuario = abrir('/jornadas/nova')
    await usuario.type(
      await screen.findByLabelText('Nome da jornada'),
      'Anos 90',
    )
    await usuario.click(screen.getByRole('link', { name: 'Diário' }))
    await usuario.click(await botao('Continuar aqui'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByLabelText('Nome da jornada')).toHaveValue('Anos 90')

    await usuario.click(screen.getByRole('link', { name: 'Diário' }))
    await usuario.click(await botao('Sair sem guardar'))
    await waitFor(() => expect(rotaAtual()).toBe('/diario'))
  })

  it('o Voltar do navegador volta um passo', async () => {
    const usuario = abrir('/biblioteca/trilhas')
    await usuario.click(
      await screen.findByRole('link', { name: 'Nova jornada' }),
    )
    await usuario.type(
      await screen.findByLabelText('Nome da jornada'),
      'Anos 90',
    )
    await usuario.click(await botao('Continuar'))
    await screen.findByRole('heading', { name: 'Quais discos entram?' })
    await usuario.click(await botao('Continuar'))
    await screen.findByRole('heading', { name: 'A ordem está boa?' })
    window.history.back()
    // Um passo por vez, sem pular nem perguntar.
    await screen.findByRole('heading', { name: 'Quais discos entram?' })
    await new Promise((certo) => setTimeout(certo, 100))
    expect(
      screen.getByRole('heading', { name: 'Quais discos entram?' }),
    ).toBeVisible()
    window.history.back()
    expect(await screen.findByLabelText('Nome da jornada')).toHaveValue(
      'Anos 90',
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('mudar a ordem', () => {
  it('pelo número e pelas setas, e volta à de lançamento sem perder a sua', async () => {
    const { jornada } = await guardar('lancamento')
    const usuario = abrir(`/jornadas/${jornada.id}/editar`)
    expect(await naOrdem()).toEqual(['Post', 'OK Computer', 'Kid A'])

    const lugar = screen.getByLabelText('Lugar de Kid A')
    await usuario.click(lugar)
    await usuario.keyboard('1{Enter}')
    expect(await naOrdem()).toEqual(['Kid A', 'Post', 'OK Computer'])
    expect(screen.getByLabelText('Lugar de Kid A')).toHaveValue('1')
    expect(screen.getByText('Ordem escolhida por você')).toBeVisible()

    ;(await botao('Mover Kid A')).focus()
    await usuario.keyboard('{ArrowRight}')
    expect(await naOrdem()).toEqual(['Post', 'Kid A', 'OK Computer'])
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mover Kid A' })).toHaveFocus(),
    )

    await usuario.click(await botao('Pôr na ordem de lançamento'))
    expect(await naOrdem()).toEqual(['Post', 'OK Computer', 'Kid A'])
    await usuario.click(await botao('Voltar à minha ordem'))
    expect(await naOrdem()).toEqual(['Post', 'Kid A', 'OK Computer'])
  })

  it('o motivo escrito vai com a jornada', async () => {
    const { jornada } = await guardar()
    const usuario = abrir(`/jornadas/${jornada.id}/editar`)
    await usuario.click(await botao('Escrever por que Kid A'))
    await usuario.keyboard('Feche os olhos.{Enter}')
    expect(
      await botao('Mudar o motivo de Kid A: Feche os olhos.'),
    ).toHaveFocus()
    await usuario.click(await botao('Guardar jornada'))
    expect(await screen.findByText('Jornada guardada.')).toBeVisible()
    expect((await banco.jornadasProprias.get(jornada.id))?.discos[0]).toEqual({
      ...KID_A,
      motivo: 'Feche os olhos.',
    })
  })
})

describe('a página da jornada', () => {
  it('mostra as duas ordens sem mudar a guardada', async () => {
    const { jornada } = await guardar()
    const usuario = abrir(`/jornadas/${jornada.id}`)
    const caminho = async () =>
      within(await screen.findByRole('list', { name: 'O caminho' }))
        .getAllByRole('link')
        .map((l) => l.getAttribute('href'))
    const enderecos = (...discos: RetratoDeAlbum[]) =>
      discos.map((d) => `/album/${d.albumId}`)
    expect(await caminho()).toEqual(enderecos(KID_A, POST, OK))
    expect(
      screen.getByText('Ordem escolhida por você: do mais novo ao mais antigo'),
    ).toBeVisible()
    await usuario.click(await botao('Ver na ordem de lançamento'))
    expect(await caminho()).toEqual(enderecos(POST, OK, KID_A))
    expect((await banco.jornadasProprias.get(jornada.id))?.ordem).toBe(
      'propria',
    )
  })

  it('apagar volta à Biblioteca, e o Desfazer traz a jornada', async () => {
    const { jornada } = await guardar()
    const usuario = abrir(`/jornadas/${jornada.id}`)
    await usuario.click(await botao('Apagar jornada'))
    await waitFor(() => expect(rotaAtual()).toBe('/biblioteca/trilhas'))
    await usuario.click(await botao(/^Desfazer/))
    expect(
      await screen.findByRole('link', { name: /^Para começar/ }),
    ).toHaveAttribute('href', `/jornadas/${jornada.id}`)
  })

  it('uma que não existe diz isso', async () => {
    abrir('/jornadas/nada')
    expect(
      await screen.findByRole('heading', { name: 'Jornada não encontrada' }),
    ).toBeVisible()
  })
})

describe('no Início', () => {
  it('entra no carrossel com o próximo da ordem dela e anda com a escuta', async () => {
    const { jornada } = await guardar()
    abrir('/')
    const inicio = within(
      await screen.findByRole('region', { name: 'Continue sua jornada' }),
    )
    expect(inicio.getByRole('link', { name: 'Para começar' })).toHaveAttribute(
      'href',
      `/jornadas/${jornada.id}`,
    )
    expect(inicio.getByRole('heading', { name: 'Kid A' })).toBeVisible()
    expect(inicio.getByText('Criada por você')).toBeVisible()
    expect(inicio.getByText('2000 · Disco 1 de 3')).toBeVisible()

    await registro.registrarEscuta(KID_A, { data: '2026-12-01' })
    expect(await inicio.findByRole('heading', { name: 'Post' })).toBeVisible()
    expect(inicio.getByText('1995 · Disco 2 de 3')).toBeVisible()
  })

  it('com tudo ouvido, vai para as completas', async () => {
    await guardar()
    for (const d of [OK, KID_A, POST])
      await registro.registrarEscuta(d, { data: '2026-12-01' })
    abrir('/')
    const completas = within(
      await screen.findByRole('region', { name: 'Jornada completa' }),
    )
    expect(
      completas.getByText('Criada por você · 3 de 3 ouvidos'),
    ).toBeVisible()
  })
})
