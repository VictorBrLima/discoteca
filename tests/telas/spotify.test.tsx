import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../src/App'
import { ambienteDoModo } from '../../src/ambiente'
import type { EdicaoMB } from '../../src/api/musicbrainz'
import type { FontesDaBusca } from '../../src/componentes/busca/fontes'
import { BancoDoUsuario, type RetratoDeFaixa } from '../../src/dados/banco'
import { criarRoteador } from '../../src/rotas'
import type { ApiDoSpotify } from '../../src/spotify/api'
import {
  configuracaoDoSpotify,
  lerTokens,
  type ConfiguracaoDoSpotify,
} from '../../src/spotify/sessao'
import { irPara } from '../endereco'

const AMBIENTE = ambienteDoModo('production')
const ALBUM = 'a0000000-0000-0000-0000-000000000001'
const EDICAO = 'e0000000-0000-0000-0000-000000000001'
const DISCO = '6dVIqQ8qmQ5GBnJ9shOYGE'
const URI = 'spotify:track:0000000000000000000001'
const AGORA = '2026-12-24T12:00:00.000Z'

const retrato: RetratoDeFaixa = {
  titulo: 'Airbag',
  posicao: '1.1',
  album: {
    albumId: ALBUM,
    titulo: 'OK Computer',
    artista: 'Radiohead',
    artistaId: 'radiohead',
    ano: 1997,
    data: '1997-05-21',
  },
}
const faixa = { gravacaoId: 'g1', albumId: ALBUM, edicaoId: EDICAO, retrato }
const edicao: EdicaoMB = {
  id: EDICAO,
  title: 'OK Computer',
  date: '1997-05-21',
  status: 'Official',
  relations: [
    {
      type: 'streaming',
      url: { resource: `https://open.spotify.com/album/${DISCO}` },
    },
  ],
}

let banco: BancoDoUsuario
let config: ConfiguracaoDoSpotify
let api: ApiDoSpotify

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-spotify-tela-${crypto.randomUUID()}`)
  config = configuracaoDoSpotify(AMBIENTE, 'cliente-teste')!
  localStorage.clear()
  api = {
    eu: vi.fn(async () => ({ id: 'ana', nome: 'Ana' })),
    faixasDoAlbum: vi.fn(async () => [
      { uri: URI, nome: 'Airbag', disco: 1, numero: 1 },
    ]),
    buscarPorIsrc: vi.fn(async () => null),
    naBiblioteca: vi.fn(async (uris: readonly string[]) =>
      uris.map(() => false),
    ),
    salvar: vi.fn(async () => undefined),
    remover: vi.fn(async () => undefined),
    criarPlaylist: vi.fn(async () => 'p0000000000000000000001'.slice(0, 22)),
    renomearPlaylist: vi.fn(async () => undefined),
    trocarFaixas: vi.fn(async () => undefined),
    musicasCurtidas: vi.fn(async () => []),
  }
})
afterEach(async () => {
  localStorage.clear()
  await banco.delete()
})

function conectar() {
  localStorage.setItem(
    config.chave,
    JSON.stringify({
      acesso: 'a',
      renovacao: 'r',
      venceEm: Date.now() + 3e6,
      usuario: 'sem-conta',
    }),
  )
}

function abrirApp(
  hash: string,
  comSpotify = true,
  gravacoesDoIsrc?: () => Promise<unknown>,
) {
  irPara(hash)
  const busca = {
    musicbrainz: {
      edicoes: vi.fn(async () => ({ dado: [edicao], vencido: false })),
      isrcs: vi.fn(async () => ({ dado: [], vencido: false })),
      gravacoesDoIsrc: vi.fn(gravacoesDoIsrc),
    },
  } as unknown as FontesDaBusca
  render(
    <App
      ambiente={AMBIENTE}
      roteador={criarRoteador()}
      banco={banco}
      busca={busca}
      spotify={comSpotify ? config : null}
      apiDoSpotify={api}
    />,
  )
  return userEvent.setup()
}

describe('Configurações › Spotify', () => {
  it('sem o Client ID no build, o Spotify não aparece', async () => {
    abrirApp('/configuracoes/conexoes', false)
    await screen.findByRole('heading', { name: 'Outros sites' })
    expect(
      screen.queryByRole('heading', { name: 'Spotify' }),
    ).not.toBeInTheDocument()
  })

  it('desconectado, oferece a conexão e explica o limite do modo pessoal', async () => {
    abrirApp('/configuracoes/conexoes')
    expect(
      await screen.findByRole('button', { name: 'Conectar ao Spotify' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/até cinco/)).toBeInTheDocument()
  })

  it('conectado, leva as favoritas às Curtidas e desconecta só aqui', async () => {
    conectar()
    await banco.favoritas.add({ ...faixa, id: 'f1', criadoEm: AGORA })
    const usuario = abrirApp('/configuracoes/conexoes')
    expect(await screen.findByText('Conectado como Ana.')).toBeInTheDocument()

    await usuario.click(
      screen.getByRole('checkbox', {
        name: 'Levar as favoritas às Músicas Curtidas',
      }),
    )
    expect(
      await screen.findByText('1 faixa foi para as Curtidas.'),
    ).toBeInTheDocument()
    expect(api.salvar).toHaveBeenCalledWith([URI])

    // O resultado continua lá depois de passar por outra aba (decisão 0087).
    await usuario.click(screen.getByRole('tab', { name: 'Backup' }))
    expect(screen.getByText('1 faixa foi para as Curtidas.')).not.toBeVisible()
    await usuario.click(screen.getByRole('tab', { name: 'Conexões' }))
    expect(screen.getByText('1 faixa foi para as Curtidas.')).toBeVisible()

    await usuario.click(screen.getByRole('button', { name: 'Desconectar' }))
    expect(
      await screen.findByRole('button', { name: 'Conectar ao Spotify' }),
    ).toBeInTheDocument()
    expect(lerTokens(config)).toBeNull()
  })

  it('conectado, leva todas as listas como playlists', async () => {
    conectar()
    await banco.listas.add({
      id: 'l1',
      nome: 'Para a estrada',
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await banco.itensLista.add({
      ...faixa,
      id: 'i1',
      listaId: 'l1',
      criadoEm: AGORA,
    })
    const usuario = abrirApp('/configuracoes/conexoes')
    // Desligada até o banco responder; antes disso, o toque não vale.
    const todas = await screen.findByRole('checkbox', {
      name: 'Levar todas as listas como playlists',
    })
    await waitFor(() => expect(todas).toBeEnabled())
    await usuario.click(todas)
    expect(
      await screen.findByText('As listas estão no Spotify.'),
    ).toBeInTheDocument()
    expect(api.criarPlaylist).toHaveBeenCalledWith(
      'Para a estrada',
      expect.anything(),
    )
    expect(api.trocarFaixas).toHaveBeenCalledWith(expect.any(String), [URI])
  })
})

describe('Configurações › Trazer as Curtidas', () => {
  it('traz as Curtidas e diz o que ficou de fora', async () => {
    conectar()
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      {
        uri: URI,
        isrc: null,
        nome: 'Faixa sem código',
        artista: 'Alguém',
        album: 'Um disco',
        adicionadaEm: AGORA,
      },
    ])
    const usuario = abrirApp('/configuracoes/conexoes')
    await usuario.click(
      await screen.findByRole('button', { name: 'Trazer as Curtidas' }),
    )
    expect(
      await screen.findByText(
        'Nenhuma Curtida nova virou favorita. 1 ficou de fora.',
      ),
    ).toBeInTheDocument()
    await usuario.click(screen.getByText('Ver as que ficaram de fora'))
    expect(
      screen.getByText('Faixa sem código, de Alguém (Um disco)'),
    ).toBeInTheDocument()
  })
})

describe('Configurações › Trazer as Curtidas, saindo da tela', () => {
  it('o andamento continua e a contagem não fica na região anunciada', async () => {
    conectar()
    const curtida = (n: number, isrc: string | null) => ({
      uri: `spotify:track:${String(n).padStart(22, '0')}`,
      isrc,
      nome: `Faixa ${n}`,
      artista: 'Alguém',
      album: '',
      adicionadaEm: AGORA,
    })
    vi.mocked(api.musicasCurtidas).mockResolvedValue([
      curtida(1, null),
      curtida(2, 'GBAYE9700002'),
    ])
    let responder = () => {}
    const espera = new Promise<void>((r) => (responder = r))
    const usuario = abrirApp('/configuracoes/conexoes', true, async () => {
      await espera
      return { dado: [], vencido: false }
    })
    await usuario.click(
      await screen.findByRole('button', { name: 'Trazer as Curtidas' }),
    )
    expect(await screen.findByText('1 de 2')).toBeInTheDocument()
    expect(screen.getByText('Conferindo as Curtidas:')).toHaveAttribute(
      'role',
      'status',
    )

    irPara('/listas')
    await waitFor(() =>
      expect(screen.queryByText('1 de 2')).not.toBeInTheDocument(),
    )
    irPara('/configuracoes/conexoes')
    expect(await screen.findByText('1 de 2')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Trazer as Curtidas' }),
    ).toBeDisabled()

    responder()
    expect(
      await screen.findByText(
        'Nenhuma Curtida nova virou favorita. 2 ficaram de fora.',
      ),
    ).toBeInTheDocument()
    expect(api.musicasCurtidas).toHaveBeenCalledTimes(1)
  })
})

describe('Lista › Levar ao Spotify', () => {
  beforeEach(async () => {
    await banco.listas.add({
      id: 'l1',
      nome: 'Para a estrada',
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    await banco.itensLista.add({
      ...faixa,
      id: 'i1',
      listaId: 'l1',
      criadoEm: AGORA,
    })
  })

  it('desconectado, a lista não mostra o botão', async () => {
    abrirApp('/listas/l1')
    await screen.findByRole('button', { name: 'Renomear a lista' })
    expect(
      screen.queryByRole('button', { name: 'Levar ao Spotify' }),
    ).not.toBeInTheDocument()
  })

  it('conectado, cria a playlist e passa a abrir no Spotify', async () => {
    conectar()
    const usuario = abrirApp('/listas/l1')
    await usuario.click(
      await screen.findByRole('button', { name: 'Levar ao Spotify' }),
    )
    expect(
      await screen.findByText(/A lista está no Spotify, como playlist privada/),
    ).toBeInTheDocument()
    expect(api.trocarFaixas).toHaveBeenCalledWith(expect.any(String), [URI])
    expect(
      await screen.findByRole('link', { name: 'Abrir no Spotify' }),
    ).toHaveAttribute(
      'href',
      expect.stringMatching(/open\.spotify\.com\/playlist\//),
    )

    await usuario.click(
      screen.getByRole('button', { name: 'Desligar do Spotify' }),
    )
    expect(
      await screen.findByRole('button', { name: 'Levar ao Spotify' }),
    ).toBeInTheDocument()
  })
})

describe('tokens de outra conta da Discoteca', () => {
  it('não contam como conexão e são esquecidos', async () => {
    localStorage.setItem(
      config.chave,
      JSON.stringify({
        acesso: 'a',
        renovacao: 'r',
        venceEm: Date.now() + 3e6,
        usuario: 'outra-conta',
      }),
    )
    abrirApp('/configuracoes/conexoes')
    expect(
      await screen.findByRole('button', { name: 'Conectar ao Spotify' }),
    ).toBeInTheDocument()
    expect(lerTokens(config)).toBeNull()
  })
})
