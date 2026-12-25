import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import type { ListaPublica, ResenhaPublica } from '../../src/conta/comunidade'
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ANA, contaFalsa } from './contaFalsa'
import { irPara } from '../endereco'

const BIA = { id: 'conta-bia', arroba: 'bia', nome: 'Bia Lima' }
const CAIO = { id: 'conta-caio', arroba: 'caio_som' }
const RETRATO = {
  albumId: 'g-clube',
  titulo: 'Clube da Esquina',
  artista: 'Milton Nascimento',
  artistaId: 'milton',
  ano: 1972,
}

const resenhaDaBia: ResenhaPublica = {
  id: 'p-bia',
  tipo: 'resenha',
  autor: BIA,
  publicadaEm: '2026-12-20T10:00:00.000Z',
  curtidas: 1,
  curti: false,
  albumId: RETRATO.albumId,
  retrato: RETRATO,
  data: '2026-12-19',
  nota: 5,
  resenha: 'Cada faixa abre uma janela.',
}

const listaDoCaio: ListaPublica = {
  id: 'p-caio',
  tipo: 'lista',
  autor: CAIO,
  publicadaEm: '2026-12-21T10:00:00.000Z',
  curtidas: 0,
  curti: false,
  nome: 'Para a estrada',
  itens: [
    {
      gravacaoId: 'gr-1',
      albumId: RETRATO.albumId,
      edicaoId: 'ed-1',
      retrato: {
        titulo: 'Tudo que você podia ser',
        posicao: '1.1',
        album: { ...RETRATO },
      },
    },
  ],
}

let banco: BancoDoUsuario
let comunidade: ComunidadeFalsa

beforeEach(async () => {
  banco = new BancoDoUsuario(`teste-comunidade-${crypto.randomUUID()}`)
  await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
  comunidade = new ComunidadeFalsa(ANA.id)
  comunidade.perfis.push(BIA, CAIO)
  comunidade.publicacoes.push(resenhaDaBia, listaDoCaio)
})

afterEach(async () => {
  cleanup()
  await banco.delete()
})

function abrir(hash: string, conta: ServicoDeConta | undefined = undefined) {
  irPara(hash)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      conta={conta}
    />,
  )
  return userEvent.setup()
}

const comConta = (hash: string) =>
  abrir(hash, contaFalsa(ANA, comunidade).servico)

describe('Comunidade (Fase 9)', () => {
  it('sem conta, explica que a comunidade precisa dela', async () => {
    abrir('/comunidade')
    expect(
      await screen.findByText('A comunidade precisa da conta'),
    ).toBeInTheDocument()
  })

  it('o feed traz só quem você segue, e a busca leva à pessoa', async () => {
    comunidade.sigo.add(BIA.id)
    const usuario = comConta('/comunidade')
    expect(
      await screen.findByText('Cada faixa abre uma janela.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Para a estrada')).toBeNull()

    await usuario.type(screen.getByLabelText('Nome ou @'), 'caio')
    await usuario.click(await screen.findByRole('link', { name: /@caio_som/ }))
    expect(
      await screen.findByRole('heading', { level: 1, name: '@caio_som' }),
    ).toBeInTheDocument()
    expect(document.title).toBe('@caio_som · Discoteca')
  })

  it('sem ninguém seguido, o feed explica como começar', async () => {
    comConta('/comunidade')
    expect(await screen.findByText('Nada por aqui ainda')).toBeInTheDocument()
  })

  it('as curtidas recebidas aparecem e ficam marcadas como vistas', async () => {
    comunidade.curtidas = [
      {
        publicacaoId: 'p-minha',
        quem: BIA,
        titulo: 'Clube da Esquina',
        tipo: 'resenha',
        em: '2026-12-22T10:00:00.000Z',
      },
    ]
    comConta('/comunidade')
    const secao = await screen.findByRole('region', {
      name: 'Curtiram o que você publicou',
    })
    expect(secao).toHaveTextContent(
      '@bia curtiu a sua resenha de Clube da Esquina',
    )
    await waitFor(async () =>
      expect((await banco.configuracoes.get('curtidasVistasAte'))?.valor).toBe(
        '2026-12-22T10:00:00.000Z',
      ),
    )
  })
})

describe('Pessoa (Fase 9)', () => {
  it('seguir e deixar de seguir', async () => {
    const usuario = comConta('/pessoa/bia')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Bia Lima' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/0 seguidores/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Seguir' }))
    expect(
      await screen.findByRole('button', { name: 'Seguindo' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(comunidade.sigo.has(BIA.id)).toBe(true)
    expect(await screen.findByText(/1 seguidor\b/)).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Seguindo' }))
    expect(
      await screen.findByRole('button', { name: 'Seguir' }),
    ).toBeInTheDocument()
    expect(comunidade.sigo.has(BIA.id)).toBe(false)
  })

  it('bloquear esconde as publicações; desbloquear nas Configurações', async () => {
    const usuario = comConta('/pessoa/bia')
    await screen.findByText('Cada faixa abre uma janela.')
    await usuario.click(screen.getByRole('button', { name: 'Bloquear' }))
    expect(await screen.findByText(/Você bloqueou @bia/)).toBeInTheDocument()
    expect(screen.queryByText('Cada faixa abre uma janela.')).toBeNull()

    cleanup()
    const outra = comConta('/configuracoes')
    const secao = await screen.findByRole('region', { name: 'Comunidade' })
    await outra.click(
      await within(secao).findByRole('button', { name: 'Desbloquear @bia' }),
    )
    expect(
      await screen.findByText('@bia foi desbloqueado.'),
    ).toBeInTheDocument()
    expect(comunidade.bloqueei.size).toBe(0)
  })

  it('um @ que ninguém usa', async () => {
    comConta('/pessoa/ninguem')
    expect(
      await screen.findByRole('heading', { name: 'Pessoa não encontrada' }),
    ).toBeInTheDocument()
  })
})

describe('Publicação aberta e denúncia (Fase 9)', () => {
  it('a lista publicada mostra as faixas, cada uma levando ao álbum', async () => {
    comConta('/comunidade/p-caio')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Para a estrada' }),
    ).toBeInTheDocument()
    const faixas = screen.getByRole('list', { name: 'Faixas da lista' })
    expect(
      within(faixas).getByRole('link', { name: /Tudo que você podia ser/ }),
    ).toHaveAttribute('href', '/album/g-clube?edicao=ed-1&faixa=gr-1')
  })

  it('denunciar pede o motivo e envia', async () => {
    const usuario = comConta('/comunidade/p-caio')
    await screen.findByRole('heading', { level: 1, name: 'Para a estrada' })
    await usuario.click(screen.getByRole('button', { name: 'Mais' }))
    await usuario.click(screen.getByRole('button', { name: 'Denunciar' }))
    const dialogo = await screen.findByRole('dialog', {
      name: 'Denunciar a lista Para a estrada',
    })
    await usuario.click(within(dialogo).getByLabelText('Ofensivo ou com ódio'))
    await usuario.type(
      within(dialogo).getByLabelText('Detalhes (opcional)'),
      'xingamento',
    )
    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Enviar denúncia' }),
    )
    expect(await screen.findByText('Denúncia enviada')).toBeInTheDocument()
    expect(comunidade.denuncias).toEqual([
      { publicacaoId: 'p-caio', motivo: 'ofensivo', detalhe: 'xingamento' },
    ])
  })

  it('uma publicação que saiu da comunidade', async () => {
    comConta('/comunidade/nao-existe')
    expect(
      await screen.findByRole('heading', { name: 'Publicação não encontrada' }),
    ).toBeInTheDocument()
  })
})

describe('Publicar uma lista (Fase 9)', () => {
  it('com @ escolhido, publica e tira num toque', async () => {
    comunidade.perfis.push({ id: ANA.id, arroba: 'ana' })
    const registro = criarRegistro(banco, { persistir: undefined })
    const { lista } = await registro.criarLista('Domingo', listaDoCaio.itens[0])
    const usuario = comConta(`/listas/${lista.id}`)
    const botao = await screen.findByRole('button', {
      name: 'Publicar a lista Domingo na comunidade',
    })
    await usuario.click(botao)
    expect(
      await screen.findByText('Publicada na comunidade.'),
    ).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([
      expect.objectContaining({ tipo: 'lista', origemId: lista.id }),
    ])
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Publicar a lista Domingo na comunidade',
        pressed: true,
      }),
    )
    expect(await screen.findByText('Tirada da comunidade.')).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([])
  })
})
