import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import type { CorrecaoNaFila } from '../../src/conta/correcoes'
import type { Usuario } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { trilhaPeloId } from '../../src/dados/trilhas/catalogo'
import { criarRoteador } from '../../src/rotas'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ConversaFalsa } from '../dados/conversaFalsa'
import { CorrecoesFalsas } from '../dados/correcoesFalsas'
import { irPara } from '../endereco'
import { ANA, contaFalsa } from './contaFalsa'

const RETRATO = { titulo: 'Clube da Esquina', artista: 'Milton Nascimento' }
const daBia: CorrecaoNaFila = {
  id: 'c-bia',
  albumId: 'g-clube',
  retrato: RETRATO,
  campo: 'genero',
  valor: { nome: 'MPB' },
  prova: 'https://exemplo.com/encarte',
  estado: 'pendente',
  criadaEm: '2026-12-20T10:00:00.000Z',
  minha: false,
  arroba: 'bia',
}
const minha: CorrecaoNaFila = {
  ...daBia,
  id: 'c-ana',
  retrato: { titulo: 'Milagre dos Peixes', artista: 'Milton Nascimento' },
  minha: true,
  arroba: 'ana',
}

let banco: BancoDoUsuario
let comunidade: ComunidadeFalsa
let correcoes: CorrecoesFalsas

beforeEach(async () => {
  banco = new BancoDoUsuario(`teste-correcoes-${crypto.randomUUID()}`)
  await banco.configuracoes.put({ chave: 'boasVindas', valor: true })
  comunidade = new ComunidadeFalsa(ANA.id)
  comunidade.perfis.push({ id: ANA.id, arroba: 'ana' })
  correcoes = new CorrecoesFalsas()
})
afterEach(async () => {
  cleanup()
  await banco.delete()
})

function abrir(rota: string, dentro: Usuario | null = ANA) {
  irPara(rota)
  render(
    <App
      ambiente={ambienteDoModo('production')}
      roteador={criarRoteador()}
      banco={banco}
      conta={contaFalsa(dentro, comunidade, correcoes).servico}
    />,
  )
  return userEvent.setup()
}

describe('Correções (decisão 0063)', () => {
  it('sem papel, só as suas: retirar a que espera e ler o motivo', async () => {
    correcoes.todas = [
      minha,
      {
        ...minha,
        id: 'c-2',
        estado: 'recusada',
        motivo: 'O link não abre.',
        decididaEm: '2026-12-22T10:00:00.000Z',
      },
      daBia,
    ]
    const usuario = abrir('/correcoes')
    expect(await screen.findByText(/O link não abre\./)).toBeInTheDocument()
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.queryByText('Clube da Esquina')).toBeNull()
    // Ver a resposta a marca como vista.
    await waitFor(async () =>
      expect((await banco.configuracoes.get('correcoesVistasAte'))?.valor).toBe(
        '2026-12-22T10:00:00.000Z',
      ),
    )
    await usuario.click(
      screen.getByRole('button', { name: /Retirar a sugestão/ }),
    )
    expect(await screen.findByText('Sugestão retirada.')).toBeInTheDocument()
    expect(correcoes.todas.map((c) => c.id)).toEqual(['c-2', 'c-bia'])
  })

  it('com cinco aceitas, pede para ser adm', async () => {
    correcoes.jaAceitas = 5
    const usuario = abrir('/correcoes')
    await usuario.click(
      await screen.findByRole('button', {
        name: 'Quero ser adm de informações',
      }),
    )
    expect(await screen.findByText(/está à espera de resposta/)).toBeVisible()
    expect(correcoes.pediu).toBe(true)
  })

  it('o adm recusa com motivo, aceita e não decide a própria', async () => {
    correcoes.papel = 'adm'
    correcoes.todas = [daBia, { ...daBia, id: 'c-3' }, minha]
    const usuario = abrir('/correcoes/fila')
    expect(await screen.findByText(/A sugestão é sua/)).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Adms/ })).toBeNull()
    const [recusar] = screen.getAllByRole('button', { name: /^Recusar/ })
    await usuario.click(recusar!)
    const dialogo = await screen.findByRole('dialog')
    expect(
      within(dialogo).getByRole('button', { name: 'Recusar' }),
    ).toBeDisabled()
    await usuario.type(within(dialogo).getByLabelText('Motivo'), 'Sem prova.')
    await usuario.click(
      within(dialogo).getByRole('button', { name: 'Recusar' }),
    )
    expect(await screen.findByText('Correção recusada.')).toBeInTheDocument()
    expect(correcoes.todas[0]).toMatchObject({
      estado: 'recusada',
      motivo: 'Sem prova.',
    })

    await usuario.click(screen.getByRole('button', { name: /^Aceitar/ }))
    await usuario.click(
      await screen.findByRole('button', { name: /^Desfazer a/ }),
    )
    await usuario.type(await screen.findByLabelText('Motivo'), 'Errei.')
    await usuario.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Desfazer',
      }),
    )
    await waitFor(() => expect(correcoes.todas[1]!.estado).toBe('desfeita'))
  })

  it('se a lista falha, tenta de novo ali mesmo (F8)', async () => {
    correcoes.todas = [minha]
    const minhas = vi
      .spyOn(correcoes, 'minhas')
      .mockRejectedValue(new Error('fora'))
    const usuario = abrir('/correcoes')
    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent(
      'A Discoteca não conseguiu abrir as suas sugestões agora.',
    )
    const botao = within(aviso).getByRole('button', { name: 'Tentar de novo' })
    await usuario.click(botao)
    await waitFor(() => expect(minhas).toHaveBeenCalledTimes(2))
    expect(
      screen.getByRole('heading', { level: 1, name: 'Correções' }),
    ).toHaveFocus()
    const deNovo = await screen.findByRole('button', { name: 'Tentar de novo' })
    minhas.mockRestore()
    await usuario.click(deNovo)
    expect(await screen.findByText('Milagre dos Peixes')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('outra pessoa respondeu antes: diz isso', async () => {
    correcoes.papel = 'adm'
    correcoes.todas = [daBia]
    const usuario = abrir('/correcoes/fila')
    const aceitar = await screen.findByRole('button', { name: /^Aceitar/ })
    correcoes.falhar = 'ja-decidida'
    await usuario.click(aceitar)
    expect(await screen.findByText(/Outra pessoa já respondeu/)).toBeVisible()
  })

  it('quem é dono aceita pedidos, retira o papel e responde a denúncias', async () => {
    correcoes.papel = 'dono'
    correcoes.gente = [
      {
        perfil: { id: 'conta-bia', arroba: 'bia' },
        pedido: 'p-1',
        desde: '2026-12-20T10:00:00.000Z',
        aceitas: 6,
        recusadas: 1,
        desfeitas: 0,
      },
    ]
    correcoes.denunciadas = [
      {
        publicacao: {
          id: 'pub-1',
          tipo: 'resenha',
          autor: { id: '', arroba: 'caio' },
          publicadaEm: '',
          curtidas: 0,
          curti: false,
          albumId: 'g-clube',
          retrato: {
            albumId: 'g-clube',
            ...RETRATO,
            artistaId: 'milton',
            ano: 1972,
          },
          data: '2026-12-19',
          resenha: 'Texto denunciado',
        },
        motivos: [{ motivo: 'ofensivo', detalhe: 'Xinga alguém' }],
      },
    ]
    const usuario = abrir('/correcoes/adms')
    expect(
      await screen.findByText(/6 aceitas, 1 recusada, 0 desfeitas/),
    ).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Aceitar @bia como adm' }),
    )
    await usuario.click(
      await screen.findByRole('button', { name: 'Retirar o papel de @bia' }),
    )
    await usuario.click(await screen.findByRole('button', { name: 'Retirar' }))
    await waitFor(() => expect(correcoes.gente).toEqual([]))

    await usuario.click(screen.getByRole('tab', { name: 'Denúncias (1)' }))
    expect(await screen.findByText('Texto denunciado')).toBeInTheDocument()
    expect(screen.getByText(/Xinga alguém/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /^Tirar do ar/ }))
    await usuario.type(await screen.findByLabelText('Motivo'), 'Ofende.')
    await usuario.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Tirar do ar',
      }),
    )
    expect(await screen.findByText('Nenhuma denúncia')).toBeInTheDocument()
    expect(correcoes.respostas).toEqual([
      { publicacaoId: 'pub-1', motivo: 'Ofende.' },
    ])
  })

  it('a pessoa dona responde à denúncia de um comentário', async () => {
    correcoes.papel = 'dono'
    const conversa = new ConversaFalsa()
    conversa.listaDeDenunciados = [
      {
        id: 'c-9',
        albumId: 'g-clube',
        ...RETRATO,
        texto: 'Comentário denunciado',
        autor: { id: 'conta-caio', arroba: 'caio' },
        motivos: [{ motivo: 'spam' }],
      },
    ]
    irPara('/correcoes/denuncias')
    render(
      <App
        ambiente={ambienteDoModo('production')}
        roteador={criarRoteador()}
        banco={banco}
        conta={contaFalsa(ANA, comunidade, correcoes, conversa).servico}
      />,
    )
    const usuario = userEvent.setup()
    expect(await screen.findByText('Comentário denunciado')).toBeInTheDocument()
    expect(
      screen.getByRole('tab', { name: 'Denúncias (1)' }),
    ).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', {
        name: 'Tirar do ar o comentário de @caio em Clube da Esquina',
      }),
    )
    await usuario.type(await screen.findByLabelText('Motivo'), 'Propaganda.')
    await usuario.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Tirar do ar',
      }),
    )
    expect(await screen.findByText('Nenhuma denúncia')).toBeInTheDocument()
    expect(conversa.decisoes).toEqual([{ id: 'c-9', motivo: 'Propaganda.' }])
  })

  it('a pessoa dona tira do ar uma jornada denunciada', async () => {
    correcoes.papel = 'dono'
    const conta = contaFalsa(ANA, comunidade, correcoes)
    const disco = { ...RETRATO, artistaId: 'milton', ano: 1972 }
    conta.jornadas.aDecidir = [
      {
        codigo: 'c1',
        arroba: 'caio',
        jornada: {
          nome: 'Minas',
          descricao: 'Compre já',
          ordem: 'propria',
          discos: [
            { ...disco, albumId: 'd1', motivo: 'Motivo do disco' },
            { ...disco, albumId: 'd2' },
          ],
        },
        motivos: [{ motivo: 'spam' }],
      },
    ]
    irPara('/correcoes/denuncias')
    render(
      <App
        ambiente={ambienteDoModo('production')}
        roteador={criarRoteador()}
        banco={banco}
        conta={conta.servico}
      />,
    )
    const usuario = userEvent.setup()
    expect(await screen.findByText('Compre já')).toBeInTheDocument()
    expect(screen.getByText(/Motivo do disco/)).toBeInTheDocument()
    expect(
      screen.getByRole('tab', { name: 'Denúncias (1)' }),
    ).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Tirar do ar a jornada Minas' }),
    )
    await usuario.type(await screen.findByLabelText('Motivo'), 'Propaganda.')
    await usuario.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Tirar do ar',
      }),
    )
    expect(await screen.findByText('Nenhuma denúncia')).toBeInTheDocument()
    expect(conta.jornadas.decisoes).toEqual([['c1', 'Propaganda.']])
  })

  it('a Comunidade avisa o que espera', async () => {
    correcoes.papel = 'adm'
    correcoes.todas = [daBia]
    abrir('/comunidade')
    expect(
      await screen.findByRole('link', { name: '1 correção na fila' }),
    ).toHaveAttribute('href', '/correcoes/fila')
  })

  it('o disco tirado some da trilha, até sem conta, e ela diz por quê', async () => {
    const trilha = trilhaPeloId('mpb')!
    const disco = trilha.discos[0]!
    correcoes.todas = [
      {
        ...daBia,
        albumId: disco.albumId,
        campo: 'trilha',
        valor: { trilhaId: 'mpb', trilha: 'MPB' },
        estado: 'aceita',
      },
    ]
    abrir('/trilhas/mpb', null)
    expect(
      await screen.findByText(/Fora da trilha por correção/),
    ).toContainElement(screen.getByRole('link', { name: disco.titulo }))
    expect(
      screen.getByText(`0 de ${trilha.discos.length - 1} ouvidos`),
    ).toBeInTheDocument()
  })

  it.each([
    ['/regras', 'Regras da comunidade'],
    ['/privacidade', 'Privacidade'],
    ['/fontes', 'De onde vêm os dados'],
  ])('%s abre sem conta', async (rota, titulo) => {
    abrir(rota, null)
    expect(
      await screen.findByRole('heading', { level: 1, name: titulo }),
    ).toBeInTheDocument()
  })
})
