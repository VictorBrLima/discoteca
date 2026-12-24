import { describe, expect, it } from 'vitest'
import {
  FORMATO_DO_ARROBA,
  fotoPermitida,
  sugerirArroba,
} from '../../src/conta/comunidade'
import { bytesDaChave } from '../../src/pwa/push'
import {
  ARTISTAS_POR_PESSOA,
  CONSULTAS_POR_RODADA,
  artistasPorPessoa,
  endpointPermitido,
  iguaisEmTempoConstante,
  janelaDeLotes,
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

describe('fotoPermitida (Fase 9)', () => {
  it('só a foto do Google', () => {
    const google = 'https://lh3.googleusercontent.com/a/abc=s96-c'
    expect(fotoPermitida(google)).toBe(google)
    expect(fotoPermitida('https://rastreio.exemplo.com/a.png')).toBeUndefined()
    expect(fotoPermitida('http://lh3.googleusercontent.com/a')).toBeUndefined()
    expect(
      fotoPermitida('https://lh3.googleusercontent.com.exemplo.com/a'),
    ).toBeUndefined()
    expect(fotoPermitida(null)).toBeUndefined()
  })
})

describe('bytesDaChave (push)', () => {
  it('lê base64url sem preenchimento', () => {
    expect([...bytesDaChave('AQID_-8')]).toEqual([1, 2, 3, 255, 239])
  })
})

/** Um id no formato do MusicBrainz a partir de um nome curto. */
const mbid = (nome: string) =>
  `${nome.padEnd(8, '0').slice(0, 8)}-0000-4000-8000-000000000000`.replace(
    /[^0-9a-f-]/g,
    'a',
  )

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
          artistaId: mbid(`${i}`),
          seguidoEm: `2026-01-${String(i + 1).padStart(2, '0')}`,
        },
      })),
      { user_id: 'u1', ambiente: 'qa', dados: { artistaId: mbid('c1') } },
      { user_id: 'u2', ambiente: 'prd', dados: { semArtista: true } },
      { user_id: 'u4', ambiente: 'prd', dados: null },
      // Fora do formato do MusicBrainz: entraria na busca como texto.
      { user_id: 'u3', ambiente: 'prd', dados: { artistaId: 'x) OR (y' } },
    ]
    const grupos = artistasPorPessoa(linhas)
    const prd = grupos.get(chaveDaPessoa('u1', 'prd'))!
    expect(prd).toHaveLength(ARTISTAS_POR_PESSOA)
    expect(prd[0]).toBe(mbid(`${ARTISTAS_POR_PESSOA + 1}`))
    expect(grupos.get(chaveDaPessoa('u1', 'qa'))).toEqual([mbid('c1')])
    expect(grupos.has(chaveDaPessoa('u2', 'prd'))).toBe(false)
    expect(grupos.has(chaveDaPessoa('u3', 'prd'))).toBe(false)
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

  it('uma rodada grande anda em janelas, hora a hora', () => {
    const muitos = Array.from(
      { length: CONSULTAS_POR_RODADA * 2 + 5 },
      (_, i) => i,
    )
    expect(janelaDeLotes([1, 2, 3], 7)).toEqual([1, 2, 3])
    expect(janelaDeLotes(muitos, 0)[0]).toBe(0)
    expect(janelaDeLotes(muitos, 1)[0]).toBe(CONSULTAS_POR_RODADA)
    expect(janelaDeLotes(muitos, 2)).toEqual([
      CONSULTAS_POR_RODADA * 2,
      CONSULTAS_POR_RODADA * 2 + 1,
      CONSULTAS_POR_RODADA * 2 + 2,
      CONSULTAS_POR_RODADA * 2 + 3,
      CONSULTAS_POR_RODADA * 2 + 4,
    ])
    expect(janelaDeLotes(muitos, 3)[0]).toBe(0)
  })

  it('só envia aos serviços de push dos navegadores', () => {
    expect(endpointPermitido('https://fcm.googleapis.com/fcm/send/abc')).toBe(
      true,
    )
    expect(
      endpointPermitido('https://updates.push.services.mozilla.com/wpush/v2/x'),
    ).toBe(true)
    expect(endpointPermitido('https://web.push.apple.com/QAB')).toBe(true)
    expect(
      endpointPermitido('https://wns2-par02p.notify.windows.com/w/?token=x'),
    ).toBe(true)
    expect(endpointPermitido('http://fcm.googleapis.com/x')).toBe(false)
    expect(endpointPermitido('https://fcm.googleapis.com:8443/x')).toBe(false)
    expect(endpointPermitido('https://169.254.169.254/latest')).toBe(false)
    expect(endpointPermitido('https://fcm.googleapis.com.exemplo.com/x')).toBe(
      false,
    )
    expect(endpointPermitido('não é endereço')).toBe(false)
  })

  it('compara o segredo inteiro', () => {
    expect(iguaisEmTempoConstante('abc', 'abc')).toBe(true)
    expect(iguaisEmTempoConstante('abc', 'abd')).toBe(false)
    expect(iguaisEmTempoConstante('abc', 'abcd')).toBe(false)
    expect(iguaisEmTempoConstante('', 'a')).toBe(false)
  })
})
