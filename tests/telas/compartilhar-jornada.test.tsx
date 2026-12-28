// Compartilhar uma jornada própria e abrir o link de outra pessoa (0107).

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import { ErroDaJornada, type JornadaRecebida } from '../../src/conta/jornadas'
import type { Usuario } from '../../src/conta/tipos'
import { BancoDoUsuario, type RetratoDeAlbum } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { irPara, rotaAtual } from '../endereco'
import { servidor } from '../msw/servidor'
import { ANA, contaFalsa } from './contaFalsa'

// O jsdom não desenha: o cartaz em si fica para o Playwright.
vi.mock('../../src/telas/album/desenharCartaz', async (original) => ({
  ...(await original<object>()),
  carregarCapa: vi.fn(async () => null),
  gerarPng: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
}))
const pintar = vi.hoisted(() =>
  vi.fn<(...dados: unknown[]) => Promise<void>>(async () => {}),
)
vi.mock('../../src/telas/jornadas/cartazDaJornada', () => ({
  pintarCartazDaJornada: pintar,
}))

const disco = (
  artista: string,
  titulo: string,
  ano: number,
): RetratoDeAlbum => ({
  albumId: `disco-${titulo.replace(/\W/g, '')}`,
  titulo,
  artista,
  artistaId: `artista-${artista}`,
  ano,
})
const DISCOS = [
  { ...disco('Emicida', 'AmarElo', 2019), motivo: 'O mais fácil de gostar.' },
  disco('Criolo', 'Nó na orelha', 2011),
]
const DADOS = {
  nome: 'Rap nacional: o começo',
  discos: DISCOS,
  ordem: 'propria' as const,
  montada: true as const,
  fraseDaOrdem: 'do mais fácil ao mais difícil',
}
const CODIGO = 'a'.repeat(32)
const DA_BIA: JornadaRecebida = {
  codigo: CODIGO,
  autor: 'Bia',
  temNotas: true,
  jornada: DADOS,
}
const DO_LINK = `/jornada?ver=rap-nacional-o-comeco-${CODIGO}`

let banco: BancoDoUsuario

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-link-${crypto.randomUUID()}`)
  servidor.use(
    http.all(/^https:\/\//, () => new HttpResponse(null, { status: 404 })),
  )
})
afterEach(async () => {
  pintar.mockClear()
  localStorage.clear()
  await banco.delete()
})

function abrir(rota: string, dentro: Usuario | null) {
  const conta = contaFalsa(dentro)
  const montar = async () => {
    // Quem já tem a conta não passa pelas boas-vindas de novo.
    if (dentro)
      await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
    irPara(rota)
    render(
      <App
        ambiente={ambienteDoModo('production')}
        roteador={criarRoteador()}
        banco={banco}
        conta={conta.servico}
      />,
    )
  }
  return { ...conta, usuario: userEvent.setup(), montar }
}
const botao = (name: string | RegExp) => screen.findByRole('button', { name })

async function comecarEEntrar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(await botao('Começar esta jornada'))
  await usuario.type(await screen.findByLabelText(/e-mail/i), 'ana@a.com')
  await usuario.click(await botao(/código/i))
  await usuario.type(await screen.findByLabelText('Código'), '123456')
  await usuario.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Entrar' }),
  )
}

describe('compartilhar a jornada que se criou', () => {
  async function abrirAJanela(comPerfil = true) {
    const { jornada } = await criarRegistro(banco, {
      persistir: undefined,
    }).guardarJornadaPropria(DADOS)
    const tudo = abrir(`/jornadas/${jornada.id}`, ANA)
    if (comPerfil)
      tudo.comunidade.perfis = [{ id: ANA.id, arroba: 'ana', nome: 'Ana' }]
    await tudo.montar()
    await tudo.usuario.click(await botao('Compartilhar'))
    return { ...tudo, id: jornada.id }
  }

  it('começa fechada; ao abrir, a jornada sobe e o link aparece', async () => {
    const { usuario, jornadas, servidor: daConta, id } = await abrirAJanela()
    const janela = await screen.findByRole('dialog', {
      name: 'Compartilhar jornada',
    })
    expect(await botao(/^Só você/)).toHaveAttribute('aria-pressed', 'true')
    expect(within(janela).queryByRole('button', { name: 'Copiar link' })).toBe(
      null,
    )
    const enviar = vi.spyOn(daConta, 'enviar')
    const receber = vi.spyOn(daConta, 'receber')

    await usuario.click(await botao(/^Quem tiver o link/))
    await usuario.click(await botao('Copiar link'))
    expect(jornadas.links.get(id)?.quem).toBe('link')
    expect(enviar.mock.calls.length + receber.mock.calls.length).not.toBe(0)
    expect(await navigator.clipboard.readText()).toMatch(
      new RegExp(`/jornada\\?ver=rap-nacional-o-comeco-${'c'.repeat(32)}$`),
    )
    expect(within(janela).getByText('Link copiado.')).toBeVisible()
    expect(within(janela).getByText(/vê “Uma jornada de Ana”/)).toBeVisible()

    await usuario.click(await botao(/^Só você/))
    await waitFor(() => expect(jornadas.links.get(id)?.quem).toBe('so-eu'))
    expect(screen.queryByRole('button', { name: 'Copiar link' })).toBe(null)
  })

  it('sem perfil, pede o @ antes de abrir para alguém', async () => {
    const { usuario, jornadas, id } = await abrirAJanela(false)
    await usuario.click(await botao(/^Quem você segue/))
    expect(jornadas.links.size).toBe(0)
    await usuario.click(await botao('Guardar e compartilhar'))
    await waitFor(() => expect(jornadas.links.get(id)?.quem).toBe('seguidos'))
  })

  it('o servidor sem o passo novo não muda nada, e a tela diz', async () => {
    const { usuario, jornadas } = await abrirAJanela()
    const opcao = await botao(/^Quem tiver o link/)
    jornadas.falhar = new ErroDaJornada('servidor-antigo')
    await usuario.click(opcao)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ainda não consegue compartilhar jornadas',
    )
    jornadas.falhar = new ErroDaJornada('servidor-antigo')
    await usuario.click(await botao(/^Público geral/))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'ainda não consegue abrir jornadas ao público geral',
      ),
    )
    expect(opcao).toHaveAttribute('aria-pressed', 'false')
  })

  it('o Público geral avisa onde ela aparece, e dá o link', async () => {
    const { usuario, jornadas, id } = await abrirAJanela()
    await usuario.click(
      await botao(/^Público geral.*na busca e na página dos artistas/),
    )
    expect(await botao('Copiar link')).toBeVisible()
    expect(jornadas.links.get(id)?.quem).toBe('publico')
  })

  it('a que saiu do ar diz o motivo, sem as opções', async () => {
    const { jornadas, id, usuario } = await abrirAJanela()
    await botao(/^Só você/)
    await usuario.click(await botao('Fechar'))
    jornadas.links.set(id, {
      codigo: CODIGO,
      quem: 'publico',
      retirada: 'Propaganda.',
    })
    await usuario.click(await botao('Compartilhar'))
    expect(await screen.findByText(/saiu do ar/)).toBeVisible()
    expect(screen.getByText('Propaganda.')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Só você/ })).toBe(null)
  })

  it('o cartaz tem dois formatos, com a ordem e o nome de quem criou', async () => {
    const { usuario } = await abrirAJanela()
    await usuario.click(await botao(/^Quem tiver o link/))
    await usuario.click(await botao(/^Imagem para compartilhar/))
    expect(
      screen.getByRole('heading', { name: 'Imagem da jornada' }),
    ).toHaveFocus()
    await screen.findByRole('img', { name: /^Cartaz: Rap nacional/ })
    await usuario.click(await botao('Publicação'))
    await waitFor(() =>
      expect(pintar).toHaveBeenLastCalledWith(
        expect.anything(),
        'publicacao',
        expect.objectContaining({
          credito: 'Uma jornada de Ana',
          ordem:
            'Ordem escolhida por quem criou: do mais fácil ao mais difícil',
        }),
        expect.anything(),
      ),
    )
  })
})

describe('abrir o link de uma jornada', () => {
  it('sem conta, mostra o convite e guarda a jornada para depois do login', async () => {
    const { usuario, jornadas, montar } = abrir(DO_LINK, null)
    jornadas.recebidas.set(CODIGO, DA_BIA)
    await montar()
    expect(
      await screen.findByRole('heading', { name: DADOS.nome, level: 1 }),
    ).toBeVisible()
    expect(screen.getByText(/2 discos, de 2011 a 2019/)).toHaveTextContent(
      'Jornada de Bia',
    )
    expect(
      screen.getByText(
        'Ordem escolhida por quem criou: do mais fácil ao mais difícil',
      ),
    ).toBeVisible()
    expect(screen.getByText(/As notas de Bia/)).toBeVisible()
    // Um convite não tem progresso, nem o botão de ouvir fora daqui.
    expect(screen.queryByText('O próximo')).toBe(null)

    await usuario.click(await botao('Ver na ordem de lançamento'))
    expect(await botao('Voltar à ordem de Bia')).toBeVisible()

    await comecarEEntrar(usuario)
    // A jornada começa sozinha, e abre na conta.
    await waitFor(() => expect(rotaAtual()).toMatch(/^\/jornadas\/[^/]+$/))
    const [guardada] = await banco.jornadasProprias.toArray()
    expect(guardada).toMatchObject({
      ...DADOS,
      de: { codigo: CODIGO, autor: 'Bia' },
    })
    // O endereço muda antes da tela, e o convite também diz "Jornada de Bia".
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /Começar esta jornada/ }),
      ).toBe(null),
    )
    expect(await screen.findByText(/· Jornada de Bia/)).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Editar jornada' })).toBe(null)
  })

  it('quem criou e abriu sem conta entra na sua, sem ganhar uma cópia', async () => {
    const { usuario, jornadas, montar } = abrir(DO_LINK, null)
    jornadas.recebidas.set(CODIGO, DA_BIA)
    await montar()
    await botao('Começar esta jornada')
    // Só com a conta o servidor diz que a jornada é dela.
    jornadas.recebidas.set(CODIGO, { ...DA_BIA, origem: 'j1' })
    await comecarEEntrar(usuario)
    await waitFor(() => expect(rotaAtual()).toBe('/jornadas/j1'))
    expect(await banco.jornadasProprias.count()).toBe(0)
  })

  it('a que já começou continua, sem outra cópia', async () => {
    const registro = criarRegistro(banco, { persistir: undefined })
    const de = { codigo: CODIGO, autor: 'Bia' }
    const primeira = await registro.comecarJornadaRecebida(DADOS, de)
    expect((await registro.comecarJornadaRecebida(DADOS, de)).id).toBe(
      primeira.id,
    )
    const { jornadas, montar } = abrir(DO_LINK, ANA)
    jornadas.recebidas.set(CODIGO, DA_BIA)
    await montar()
    expect(
      await screen.findByRole('link', { name: 'Continuar esta jornada' }),
    ).toHaveAttribute('href', `/jornadas/${primeira.id}`)
  })

  it('quem criou volta à sua, sem poder começar a própria', async () => {
    const { jornadas, montar } = abrir(DO_LINK, ANA)
    jornadas.recebidas.set(CODIGO, { ...DA_BIA, origem: 'j1' })
    await montar()
    expect(
      await screen.findByRole('link', { name: 'Abrir a sua jornada' }),
    ).toHaveAttribute('href', '/jornadas/j1')
    expect(screen.queryByText(/As notas de Bia/)).toBe(null)
  })

  it('denuncia a de outra pessoa e chega ao perfil dela', async () => {
    const { usuario, jornadas, montar } = abrir(DO_LINK, ANA)
    jornadas.recebidas.set(CODIGO, { ...DA_BIA, arroba: 'bia' })
    await montar()
    expect(
      await screen.findByRole('link', { name: 'Ver o perfil de Bia' }),
    ).toHaveAttribute('href', '/pessoa/bia')
    await usuario.click(await botao('Denunciar esta jornada'))
    await usuario.type(await screen.findByLabelText(/^Detalhes/), 'Copiada')
    await usuario.click(await botao('Enviar denúncia'))
    expect(await screen.findByText(/bloqueie no perfil dela/)).toBeVisible()
    expect(jornadas.denuncias).toEqual([[CODIGO, 'spam', 'Copiada']])
  })

  it('sem conta, denunciar pede para entrar', async () => {
    const { usuario, jornadas, montar } = abrir(DO_LINK, null)
    jornadas.recebidas.set(CODIGO, DA_BIA)
    await montar()
    await usuario.click(await botao('Denunciar esta jornada'))
    expect(await screen.findByLabelText(/e-mail/i)).toBeVisible()
    expect(jornadas.denuncias).toEqual([])
  })

  it('a que é só para quem o autor segue oferece entrar', async () => {
    const { usuario, jornadas, montar } = abrir(DO_LINK, null)
    jornadas.recebidas.set(CODIGO, 'restrita')
    await montar()
    expect(
      await screen.findByRole('heading', {
        name: 'Esta jornada é só para algumas pessoas',
      }),
    ).toBeVisible()
    await usuario.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Entrar' }),
    )
    expect(await screen.findByRole('dialog')).toBeVisible()
  })

  it.each([DO_LINK, '/jornada', '/jornada?ver=cortado'])(
    'sem a jornada, %s diz que não achou',
    async (rota) => {
      await abrir(rota, null).montar()
      expect(
        await screen.findByRole('heading', { name: 'Jornada não encontrada' }),
      ).toBeVisible()
    },
  )
})
