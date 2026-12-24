import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErroApi } from '../../src/api/erros'
import type { AlbumDaBuscaMB } from '../../src/api/musicbrainz'
import { BancoDoUsuario } from '../../src/dados/banco'
import { conferirLancamentos } from '../../src/dados/conferirLancamentos'
import type { LancamentosAvisados } from '../../src/dominio/avisos'

let banco: BancoDoUsuario
beforeEach(() => {
  banco = new BancoDoUsuario(`teste-conferir-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await banco.delete()
})

const AGORA = new Date('2026-12-23T15:00:00Z')
const album = (id: string, data: string): AlbumDaBuscaMB => ({
  id,
  title: `Disco ${id}`,
  score: 100,
  'first-release-date': data,
  'artist-credit': [
    {
      name: 'Gal Costa',
      joinphrase: ' & ',
      artist: { id: 'outro', name: 'Gal Costa' },
    },
    { name: 'Caetano', artist: { id: 'caetano', name: 'Caetano' } },
  ],
})

function fonte(albuns: AlbumDaBuscaMB[]) {
  return {
    lancamentosDosArtistas: vi.fn(async () => ({
      dado: albuns,
      vencido: false,
    })),
  }
}

describe('conferirLancamentos', () => {
  it('sem seguidos, não vai à fonte', async () => {
    const musicbrainz = fonte([])
    expect(
      await conferirLancamentos({ banco, musicbrainz, agora: AGORA }),
    ).toEqual([])
    expect(musicbrainz.lancamentosDosArtistas).not.toHaveBeenCalled()
  })

  it('com a rede falhando, não conta como conferência', async () => {
    await banco.seguidos.put({
      artistaId: 'caetano',
      nome: 'Caetano',
      seguidoEm: '2026-12-01T10:00:00Z',
    })
    const musicbrainz = {
      lancamentosDosArtistas: vi.fn(async () => ({
        dado: [],
        vencido: true,
        erro: new ErroApi('sem-rede', 'MusicBrainz'),
      })),
    }
    await expect(
      conferirLancamentos({ banco, musicbrainz, agora: AGORA }),
    ).rejects.toMatchObject({ tipo: 'sem-rede' })
    expect(await banco.configuracoes.get('lancamentosAvisados')).toBeUndefined()
  })

  it('pede os 14 dias dos seguidos, guarda os avisos e não repete em 6 horas', async () => {
    await banco.seguidos.put({
      artistaId: 'caetano',
      nome: 'Caetano',
      seguidoEm: '2026-12-01T10:00:00Z',
    })
    const musicbrainz = fonte([
      album('novo', '2026-12-21'),
      album('parcial', '2026'),
    ])
    const novos = await conferirLancamentos({
      banco,
      musicbrainz,
      agora: AGORA,
    })
    expect(musicbrainz.lancamentosDosArtistas).toHaveBeenCalledWith(
      ['caetano'],
      '2026-12-09',
      '2026-12-23',
      { prioridade: 'baixa' },
    )
    expect(novos).toEqual([
      expect.objectContaining({
        albumId: 'novo',
        artista: 'Gal Costa & Caetano',
        artistaId: 'caetano',
      }),
    ])
    const guardado = (await banco.configuracoes.get('lancamentosAvisados'))
      ?.valor as LancamentosAvisados
    expect(guardado.avisos).toHaveLength(1)

    const depois = new Date(AGORA.getTime() + 60 * 60 * 1000)
    expect(
      await conferirLancamentos({ banco, musicbrainz, agora: depois }),
    ).toEqual([])
    expect(musicbrainz.lancamentosDosArtistas).toHaveBeenCalledTimes(1)
  })
})
