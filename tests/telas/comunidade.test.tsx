import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import type { ListaPublica, ResenhaPublica } from '../../src/conta/comunidade'
import type { ServicoDeConta } from '../../src/conta/tipos'
import { BancoDoUsuario } from '../../src/dados/banco'
import { criarRegistro } from '../../src/dados/registro'
import { criarRoteador } from '../../src/rotas'
import { ComunidadeFalsa } from '../dados/comunidadeFalsa'
import { ANA, contaFalsa } from './contaFalsa'
import { servidor } from '../msw/servidor'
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

  it('o Voltar sai da Comunidade, mesmo depois de ver os destaques', async () => {
    const usuario = comConta('/explorar')
    const portas = within(await screen.findByRole('main'))
    await usuario.click(
      await portas.findByRole('link', { name: /^Comunidade/ }),
    )
    await usuario.click(
      await screen.findByRole('link', { name: 'Ver as resenhas em destaque' }),
    )
    expect(
      await screen.findByRole('tab', { name: 'Em destaque', selected: true }),
    ).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Voltar para Explorar' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Explorar' }),
    ).toBeInTheDocument()
  })

  it('de um link direto, o Voltar leva ao Explorar', async () => {
    comConta('/comunidade')
    expect(
      await screen.findByRole('link', { name: 'Voltar para Explorar' }),
    ).toHaveAttribute('href', expect.stringContaining('/explorar'))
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
    const usuario = comConta('/comunidade')
    // De qualquer tela, o número está na barra, em Explorar (decisão 0074).
    expect(
      await screen.findByRole('link', { name: 'Explorar, 1 aviso novo' }),
    ).toHaveAttribute('href', '/explorar')
    await usuario.click(await screen.findByRole('tab', { name: 'Avisos (1)' }))
    expect(
      await screen.findByRole('link', {
        name: '@bia curtiu a sua resenha de Clube da Esquina',
      }),
    ).toHaveAttribute('href', '/comunidade/p-minha')
    expect(screen.getByText('Novo')).toBeInTheDocument()
    await waitFor(async () =>
      expect((await banco.configuracoes.get('curtidasVistasAte'))?.valor).toBe(
        '2026-12-22T10:00:00.000Z',
      ),
    )
    // A marca fica enquanto a pessoa lê; a contagem da aba, não.
    await screen.findByRole('tab', { name: 'Avisos' })
    // A barra lê a marca por conta própria, e pode mudar logo depois da aba.
    expect(
      await screen.findByRole('link', { name: 'Explorar' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Novo')).toBeInTheDocument()
  })

  it('em destaque, a resenha de um disco não ouvido chega trancada', async () => {
    const usuario = comConta('/comunidade?aba=destaque')
    expect(
      await screen.findByText('A nota e a resenha abrem depois da sua escuta.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Cada faixa abre uma janela.')).toBeNull()
    await criarRegistro(banco, { persistir: undefined }).registrarEscuta(
      RETRATO,
      { data: '2026-12-01' },
    )
    expect(
      await screen.findByText('Cada faixa abre uma janela.'),
    ).toBeInTheDocument()
    // Sem curtida, a lista do Caio e o que ninguém curtiu ficam de fora.
    expect(screen.queryByText('Para a estrada')).toBeNull()
    await usuario.click(screen.getByRole('tab', { name: 'Seguindo' }))
    expect(await screen.findByText('Nada por aqui ainda')).toBeInTheDocument()
  })
})

describe('Gosto em comum (decisão 0068)', () => {
  const disco = (n: number) => ({
    ...RETRATO,
    albumId: `g-${n}`,
    titulo: `Disco ${n}`,
  })
  const NOTAS = [5, 5, 4, 4, 5] as const

  it('compara as notas publicadas com as minhas', async () => {
    const registro = criarRegistro(banco, { persistir: undefined })
    for (const n of [1, 2, 3, 4]) await registro.darNota(disco(n), 5)
    await registro.darNota(disco(5), 2)
    comunidade.notas.set(
      BIA.id,
      NOTAS.map((nota, i) => ({ nota, retrato: disco(i + 1) })),
    )
    comConta('/pessoa/bia')
    const gosto = await screen.findByRole('region', { name: 'Gosto em comum' })
    // 100, 100, 60, 60 e 0.
    expect(gosto).toHaveTextContent('64%')
    expect(gosto).toHaveTextContent('nos 5 discos que vocês dois avaliaram')
    expect(
      within(gosto).getByRole('link', { name: /^Disco 5/ }),
    ).toHaveTextContent('você 2 · @bia 5')
  })

  it('com poucos discos, diz quantos já são iguais', async () => {
    await criarRegistro(banco, { persistir: undefined }).darNota(disco(1), 5)
    comunidade.notas.set(BIA.id, [{ nota: 5, retrato: disco(1) }])
    comConta('/pessoa/bia')
    const gosto = await screen.findByRole('region', { name: 'Gosto em comum' })
    expect(gosto).toHaveTextContent('Por enquanto, 1.')
    expect(gosto).not.toHaveTextContent('%')
  })

  it('sem nota publicada, não fala do assunto', async () => {
    comConta('/pessoa/bia')
    await screen.findByRole('heading', { name: 'Publicações' })
    expect(screen.queryByText('Gosto em comum')).toBeNull()
  })
})

describe('Pessoa (Fase 9)', () => {
  it('de um link direto, o Voltar leva à Comunidade', async () => {
    comConta('/pessoa/bia')
    await screen.findByRole('heading', { level: 1, name: 'Bia Lima' })
    expect(
      screen.getByRole('link', { name: 'Voltar para Comunidade' }),
    ).toHaveAttribute('href', '/comunidade')
  })

  it('pelo caminho, o Voltar leva à tela de onde se veio', async () => {
    comunidade.sigo.add(BIA.id)
    const usuario = comConta('/comunidade')
    await usuario.click(await screen.findByRole('link', { name: /Bia Lima/ }))
    await screen.findByRole('heading', { level: 1, name: 'Bia Lima' })
    await usuario.click(
      screen.getByRole('button', { name: 'Voltar para Comunidade' }),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Comunidade' }),
    ).toBeInTheDocument()
  })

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

describe('Quem vê o que publico (decisão 0065)', () => {
  const registroDaAna = () => criarRegistro(banco, { persistir: undefined })

  it('publica para todos, fecha para quem segue e tira', async () => {
    comunidade.perfis.push({ id: ANA.id, arroba: 'ana' })
    const { lista } = await registroDaAna().criarLista(
      'Domingo',
      listaDoCaio.itens[0],
    )
    const usuario = comConta(`/listas/${lista.id}`)
    const escolher = async (botao: string, opcao: RegExp) => {
      await usuario.click(await screen.findByRole('button', { name: botao }))
      const painel = screen.getByRole('dialog', {
        name: 'Quem vê a lista Domingo',
      })
      await usuario.click(within(painel).getByRole('button', { name: opcao }))
    }
    await escolher('Publicar a lista Domingo', /^Todos/)
    expect(
      await screen.findByText('Publicada na comunidade.'),
    ).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([
      expect.objectContaining({ origemId: lista.id, quemVe: 'todos' }),
    ])
    await escolher('Todos: quem vê a lista Domingo', /^Quem você segue/)
    expect(
      await screen.findByText('Publicada só para quem você segue.'),
    ).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([
      expect.objectContaining({ origemId: lista.id, quemVe: 'seguidos' }),
    ])
    await escolher('Quem você segue: quem vê a lista Domingo', /^Só você/)
    expect(await screen.findByText('Tirada da comunidade.')).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([])
  })

  it('sem o SQL novo no servidor, não publica para todos no lugar', async () => {
    comunidade.perfis.push({ id: ANA.id, arroba: 'ana' })
    comunidade.servidorAntigo = true
    const { lista } = await registroDaAna().criarListaDeDiscos(
      'Da vida',
      RETRATO,
    )
    const usuario = comConta(`/listas/${lista.id}`)
    await usuario.click(
      await screen.findByRole('button', { name: 'Publicar a lista Da vida' }),
    )
    await usuario.click(
      screen.getByRole('button', { name: /^Quem você segue/ }),
    )
    expect(
      await screen.findByText(/^A Discoteca ainda não consegue mostrar/),
    ).toBeInTheDocument()
    expect(comunidade.minhas).toEqual([])
  })

  it('os cinco discos começam só seus; mostrar pede o @', async () => {
    servidor.use(
      http.get('https://musicbrainz.org/ws/2/artist/:mbid', () =>
        HttpResponse.json({}, { status: 404 }),
      ),
      http.get('https://query.wikidata.org/sparql', () =>
        HttpResponse.json({ results: { bindings: [] } }),
      ),
    )
    await registroDaAna().registrarEscuta(RETRATO, { data: '2026-12-01' })
    await banco.configuracoes.put({
      chave: 'vitrine',
      valor: [RETRATO.albumId],
    })
    const usuario = comConta('/perfil')
    expect(await screen.findByText('Agora só você vê.')).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', {
        name: 'Mostrar na comunidade os seus cinco discos',
      }),
    )
    await usuario.click(screen.getByRole('button', { name: /^Todos/ }))
    expect(await banco.configuracoes.get('vitrinePublica')).toBeUndefined()
    await usuario.click(
      await screen.findByRole('button', { name: 'Guardar e mostrar' }),
    )
    expect(
      await screen.findByRole('link', { name: 'sua página' }),
    ).toBeInTheDocument()
    expect((await banco.configuracoes.get('vitrinePublica'))?.valor).toBe(
      'todos',
    )
    const botao = screen.getByRole('button', {
      name: 'Todos: quem vê os seus cinco discos',
    })
    await waitFor(() => expect(botao).toHaveAttribute('aria-disabled', 'false'))
    await usuario.click(botao)
    await usuario.click(screen.getByRole('button', { name: /^Só você/ }))
    expect(await screen.findByText('Agora só você vê.')).toBeInTheDocument()
    // Fica guardado, e não apagado: um valor novo vence o de outro aparelho.
    expect((await banco.configuracoes.get('vitrinePublica'))?.valor).toBe(
      'ninguem',
    )
  })
})

describe('Discos na comunidade (decisão 0065)', () => {
  it('a página da pessoa mostra os discos que ela escolheu mostrar', async () => {
    comunidade.cincoDiscos.set(BIA.id, [RETRATO])
    comConta('/pessoa/bia')
    const discos = await screen.findByRole('region', {
      name: 'Discos escolhidos',
    })
    expect(
      within(discos).getByRole('link', { name: 'Clube da Esquina' }),
    ).toHaveAttribute('href', '/album/g-clube')
  })

  it('sem escolher, a página não fala deles', async () => {
    comConta('/pessoa/bia')
    await screen.findByRole('heading', { name: 'Publicações' })
    expect(screen.queryByText('Discos escolhidos')).toBeNull()
  })

  it('a lista de discos publicada mostra os discos na ordem', async () => {
    comunidade.publicacoes.push({
      ...listaDoCaio,
      id: 'p-discos',
      nome: 'Da vida',
      itens: [],
      discos: [{ ...RETRATO, albumId: 'g-2', titulo: 'Dois' }, RETRATO],
    })
    comConta('/comunidade/p-discos')
    const discos = await screen.findByRole('list', { name: 'Discos da lista' })
    expect(
      within(discos)
        .getAllByRole('link')
        .map((l) => l.getAttribute('href')),
    ).toEqual(['/album/g-2', '/album/g-clube'])
    expect(screen.getAllByText('2 discos').length).toBeGreaterThan(0)
  })
})
