import { describe, expect, it } from 'vitest'
import type { ListenBrainz } from '../../src/api/listenbrainz'
import type { Wikidata } from '../../src/api/wikidata'
import { discosRecomendados } from '../../src/dados/discosRecomendados'

const BLEACH = { id: 'bleach', titulo: 'Bleach' }
const NEVERMIND = { id: 'nevermind', titulo: 'Nevermind' }

const fontes = (escutas: () => Promise<Map<string, number>>) => ({
  wikidata: {
    discosDosArtistas: async () => ({
      dado: new Map([['nirvana', [BLEACH, NEVERMIND]]]),
      vencido: false,
    }),
  } as unknown as Wikidata,
  listenbrainz: {
    escutasDosAlbuns: async () => ({ dado: await escutas(), vencido: false }),
  } as unknown as ListenBrainz,
})
const escolher = async (escutas: () => Promise<Map<string, number>>) =>
  (
    await discosRecomendados(['nirvana', 'sem-disco'], fontes(escutas), {
      esperaMs: 5,
    })
  ).get('nirvana')

describe('o disco de cada artista recomendado (decisão 0076)', () => {
  it('é o mais ouvido', async () => {
    expect(await escolher(async () => new Map([['nevermind', 9]]))).toBe(
      NEVERMIND,
    )
  })

  it.each([
    ['falha', () => Promise.reject(new Error('fora'))],
    ['demora', () => new Promise<never>(() => {})],
  ])(
    'quando a contagem de escutas %s, é o mais conhecido',
    async (_, escutas) => {
      expect(await escolher(escutas)).toBe(BLEACH)
    },
  )
})
