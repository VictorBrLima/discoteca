import { describe, expect, it } from 'vitest'
import { FORMATO_DO_ARROBA, sugerirArroba } from '../../src/conta/comunidade'
import { bytesDaChave } from '../../src/pwa/push'
import {
  ARTISTAS_POR_PESSOA,
  artistasPorPessoa,
  chaveDaPessoa,
  discosDaResposta,
  enderecoDoLote,
  inscricaoVencida,
  lotes,
  novosDaPessoa,
  somarDias,
  textoDoPush,
  type AlbumMB,
} from '../../supabase/functions/conferir-lancamentos/logica'

describe('sugerirArroba (Fase 9)', () => {
  it.each([
    ['Ana Souza', 'ana_souza'],
    ['joão.silva@exemplo.com', 'joao_silva'],
    ['  Zé  ', 'ze_disco'],
    ['Maria Conceição de Albuquerque', 'maria_conceicao_de_a'],
    ['', '_disco'],
  ])('%j vira %j', (base, esperado) => {
    expect(sugerirArroba(base)).toBe(esperado)
  })

  it('a sugestão de um nome comum passa no formato', () => {
    expect(FORMATO_DO_ARROBA.test(sugerirArroba('Ana Souza'))).toBe(true)
    expect(FORMATO_DO_ARROBA.test('Ana')).toBe(false)
    expect(FORMATO_DO_ARROBA.test('ab')).toBe(false)
  })
})

describe('bytesDaChave (push)', () => {
  it('lê base64url sem preenchimento', () => {
    expect([...bytesDaChave('AQID_-8')]).toEqual([1, 2, 3, 255, 239])
  })
})

const album = (
  id: string,
  artistas: string[],
  extra: Partial<AlbumMB> = {},
): AlbumMB => ({
  id,
  title: `Disco ${id}`,
  'first-release-date': '2026-12-20',
  'artist-credit': artistas.map((a, i) => ({
    name: a.toUpperCase(),
    joinphrase: i < artistas.length - 1 ? ' & ' : '',
    artist: { id: a },
  })),
  ...extra,
})

describe('conferir-lancamentos (Edge Function, Fase 9)', () => {
  it('agrupa os seguidos por pessoa e ambiente, do mais novo, com limite', () => {
    const linhas = [
      ...Array.from({ length: ARTISTAS_POR_PESSOA + 2 }, (_, i) => ({
        user_id: 'u1',
        ambiente: 'prd',
        dados: {
          artistaId: `a${i}`,
          seguidoEm: `2026-01-${String(i + 1).padStart(2, '0')}`,
        },
      })),
      { user_id: 'u1', ambiente: 'qa', dados: { artistaId: 'q1' } },
      { user_id: 'u2', ambiente: 'prd', dados: { semArtista: true } },
    ]
    const grupos = artistasPorPessoa(linhas)
    const prd = grupos.get(chaveDaPessoa('u1', 'prd'))!
    expect(prd).toHaveLength(ARTISTAS_POR_PESSOA)
    expect(prd[0]).toBe(`a${ARTISTAS_POR_PESSOA + 1}`)
    expect(grupos.get(chaveDaPessoa('u1', 'qa'))).toEqual(['q1'])
    expect(grupos.has(chaveDaPessoa('u2', 'prd'))).toBe(false)
  })

  it('lotes, dias e a busca do MusicBrainz', () => {
    expect(lotes([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(somarDias('2026-03-01', -14)).toBe('2026-02-15')
    const url = new URL(enderecoDoLote(['a', 'b'], '2026-12-10', '2026-12-24'))
    expect(url.searchParams.get('query')).toBe(
      'arid:(a OR b) AND primarytype:album AND firstreleasedate:[2026-12-10 TO 2026-12-24]',
    )
    expect(url.searchParams.get('fmt')).toBe('json')
  })

  it('só discos de estúdio com a data completa', () => {
    const discos = discosDaResposta([
      album('ok', ['a', 'b']),
      album('ao-vivo', ['a'], { 'secondary-types': ['Live'] }),
      album('sem-dia', ['a'], { 'first-release-date': '2026-12' }),
    ])
    expect(discos).toEqual([
      {
        albumId: 'ok',
        titulo: 'Disco ok',
        artista: 'A & B',
        artistaIds: ['a', 'b'],
        data: '2026-12-20',
      },
    ])
  })

  it('avisa cada disco uma vez, só dos artistas da pessoa', () => {
    const discos = discosDaResposta([
      album('1', ['a']),
      album('2', ['b']),
      album('3', ['c']),
      album('1', ['a']),
    ])
    expect(
      novosDaPessoa(discos, ['a', 'b'], new Set(['2'])).map((d) => d.albumId),
    ).toEqual(['1'])
  })

  it('o texto do push, como o da notificação local', () => {
    const [um, dois, tres] = discosDaResposta([
      album('1', ['a']),
      album('2', ['b']),
      album('3', ['c']),
    ])
    expect(textoDoPush([um])).toEqual({
      titulo: 'Disco novo de A',
      corpo: 'Disco 1',
      endereco: '#/novidades',
    })
    expect(textoDoPush([um, dois]).corpo).toBe('A e B')
    expect(textoDoPush([um, dois, tres])).toMatchObject({
      titulo: '3 discos novos',
      corpo: 'A, B e mais 1',
    })
  })

  it('404 e 410 dizem que a inscrição venceu', () => {
    expect(inscricaoVencida(410)).toBe(true)
    expect(inscricaoVencida(404)).toBe(true)
    expect(inscricaoVencida(500)).toBe(false)
    expect(inscricaoVencida(undefined)).toBe(false)
  })
})
