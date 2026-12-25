import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BancoDoUsuario } from '../../src/dados/banco'
import {
  lerAlbumConhecido,
  lerArtistaConhecido,
} from '../../src/dados/conhecidos'

const AGORA = '2026-12-25T12:00:00.000Z'
let banco: BancoDoUsuario
let consultas: QueryClient

beforeEach(() => {
  banco = new BancoDoUsuario(`teste-conhecidos-${crypto.randomUUID()}`)
  consultas = new QueryClient()
})
afterEach(async () => {
  consultas.clear()
  await banco.delete()
})

const album = (id: string) => lerAlbumConhecido(id, { consultas, banco })
const artista = (id: string) => lerArtistaConhecido(id, { consultas, banco })
const credito = (nome: string, id: string) => [
  { name: nome, artist: { id, name: nome } },
]

describe('o que já se sabe do disco (0055)', () => {
  it('sem nada, null', async () => {
    expect(await album('d1')).toBeNull()
    expect(await artista('a1')).toBeNull()
  })

  it('da discografia aberta, com o nome do artista', async () => {
    consultas.setQueryData(['discografia', 'a1'], {
      vencido: false,
      dado: {
        total: 1,
        grupos: [
          {
            id: 'd1',
            title: 'AmarElo',
            'first-release-date': '2019-10-30',
            'primary-type': 'Album',
            'secondary-types': [],
          },
        ],
      },
    })
    // Sem o nome do artista, o registro ficaria incompleto: espera a rede.
    expect(await album('d1')).toBeNull()

    consultas.setQueryData(['artista', 'a1'], {
      vencido: false,
      dado: { id: 'a1', name: 'Emicida' },
    })
    expect(await album('d1')).toEqual({
      id: 'd1',
      title: 'AmarElo',
      'first-release-date': '2019-10-30',
      'primary-type': 'Album',
      'secondary-types': [],
      'artist-credit': credito('Emicida', 'a1'),
    })
  })

  it('do banco do usuário, sem inventar o tipo', async () => {
    await banco.biblioteca.put({
      albumId: 'd1',
      situacao: 'quero-ouvir',
      retrato: {
        albumId: 'd1',
        titulo: 'AmarElo',
        artista: 'Emicida',
        artistaId: 'a1',
        ano: 2019,
      },
      criadoEm: AGORA,
      alteradoEm: AGORA,
    })
    expect(await album('d1')).toEqual({
      id: 'd1',
      title: 'AmarElo',
      'first-release-date': '2019',
      'artist-credit': credito('Emicida', 'a1'),
    })
    // O crédito de um disco pode ser de mais de um artista: não é o nome dele.
    expect(await artista('a1')).toBeNull()
  })

  it('do Em alta, só com o id do artista', async () => {
    const emAlta = (artistaId?: string) =>
      consultas.setQueryData(['em-alta'], {
        vencido: false,
        dado: {
          albuns: [{ id: 'd1', titulo: 'ARIRANG', artista: 'BTS', artistaId }],
          artistas: [],
        },
      })
    emAlta()
    expect(await album('d1')).toBeNull()
    emAlta('a1')
    expect((await album('d1'))?.title).toBe('ARIRANG')
  })
})
