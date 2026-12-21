import { describe, expect, it } from 'vitest'
import type { GravacaoDaBuscaMB } from '../../src/api/musicbrainz'
import { prepararConsulta, resultadosLocais } from '../../src/dominio/busca'
import {
  agruparMusicas,
  chaveDaMusica,
  ordenarMusicas,
  origemDaGravacao,
  versaoDaGravacao,
} from '../../src/dominio/musicas'
import karmaPolice from '../fixtures/musicbrainz/busca-musica-karma-police-recorte.json'

type Edicao = NonNullable<GravacaoDaBuscaMB['releases']>[number]

/** Uma edição do álbum `album`, com os tipos e a data. */
function edicao(
  album: string,
  date: string | undefined,
  tipos: string[] = ['Album'],
  extra: Partial<Edicao> = {},
): Edicao {
  const [primario, ...secundarios] = tipos
  return {
    id: `${album}-${date}`,
    title: album,
    status: 'Official',
    ...(date !== undefined && { date }),
    'release-group': {
      id: `rg-${album}`,
      title: album,
      'primary-type': primario,
      'secondary-types': secundarios,
    },
    ...extra,
  }
}
function gravacao(
  id: string,
  title: string,
  artista: string,
  releases: Edicao[] = [edicao(`disco de ${id}`, '2000')],
  extra: Partial<GravacaoDaBuscaMB> = {},
): GravacaoDaBuscaMB {
  return {
    id,
    title,
    'artist-credit': [
      { name: artista, artist: { id: artista, name: artista } },
    ],
    releases,
    ...extra,
  }
}
const ids = (musicas: ReadonlyArray<{ mbid: string }>) =>
  musicas.map((m) => m.mbid)

describe('a versão de uma gravação (história 12)', () => {
  it.each([
    ['Creep (live)', ''],
    ['Creep - Ao Vivo', ''],
    ['Creep', 'live, 1997-06-28: Glastonbury'],
    ['Creep (acoustic)', ''],
    ['Creep (Cid remix)', ''],
    ['Creep [demo]', ''],
    ['Creep (Dance mix) (remastered)', ''],
    ['Creep', 'music video'],
    ['Creep (live) (Anniversary Edition)', ''],
  ])('esconde "%s" (%s)', (titulo, nota) => {
    expect(versaoDaGravacao(titulo, nota)).toBe('escondida')
  })

  it.each([
    'Live Forever',
    'Live and Let Die',
    'Demolition Man',
    'Creep (2011 remaster)',
    'Strobe (original mix)',
    'Creep - Album Version',
    '(Don’t Fear) The Reaper',
    'Nothing Compares 2 U',
  ])('"%s" é uma versão original', (titulo) => {
    expect(versaoDaGravacao(titulo)).toBe('original')
  })

  it('a nota que cita o disco não esconde a original', () => {
    expect(versaoDaGravacao('Theme', 'from the film Live and Let Die')).toBe(
      'original',
    )
  })

  it('"Taylor’s Version" e "re-recorded" são regravações', () => {
    expect(versaoDaGravacao('Love Story (Taylor’s Version)')).toBe('regravacao')
    expect(versaoDaGravacao('Vogue', 're-recorded')).toBe('regravacao')
  })
})

describe('o álbum de origem (fase-1.md, Termos)', () => {
  const origem = (...edicoes: Edicao[]) => origemDaGravacao(edicoes)?.edicao.id

  it('o álbum de estúdio mais antigo, mesmo com single e coletânea antes', () => {
    expect(
      origem(
        edicao('Coletânea', '1990', ['Album', 'Compilation']),
        edicao('Single', '1992', ['Single']),
        edicao('Estúdio', '1997'),
        edicao('Estúdio', '1993-02-22'),
        edicao('Outro', '1995'),
      ),
    ).toBe('Estúdio-1993-02-22')
  })

  it('sem álbum de estúdio, o lançamento mais antigo', () => {
    expect(
      origem(
        edicao('Coletânea', '1995', ['Album', 'Compilation']),
        edicao('Single', '1992', ['Single']),
      ),
    ).toBe('Single-1992')
  })

  it('o tributo de vários artistas não passa por álbum de estúdio', () => {
    const varios = {
      'artist-credit': [
        {
          name: 'Various Artists',
          artist: { id: '89ad4ac3-39f7-470e-963a-56509c546377' },
        },
      ],
    }
    expect(
      origem(
        edicao('Tributo', '1990', ['Album'], varios),
        edicao('Dela', '1999'),
      ),
    ).toBe('Dela-1999')
  })

  it('sem data fica por último; pirata, ao vivo, remix e demo não servem', () => {
    expect(origem(edicao('A', undefined), edicao('B', '2001'))).toBe('B-2001')
    expect(
      origem(
        edicao('Pirata', '1997', ['Album'], { status: 'Bootleg' }),
        edicao('Show', '1997', ['Album', 'Live']),
        edicao('Remixes', '1997', ['Album', 'Remix']),
        edicao('Demos', '1997', ['Album', 'Demo']),
      ),
    ).toBeUndefined()
  })
})

describe('agruparMusicas (histórias 10 a 12)', () => {
  it('a mesma música em várias gravações é uma linha, a do álbum de origem', () => {
    const musicas = agruparMusicas([
      gravacao('col', 'Creep', 'Radiohead', [
        edicao('The Best Of', '2008', ['Album', 'Compilation']),
      ]),
      gravacao('orig', 'Creep', 'Radiohead', [edicao('Pablo Honey', '1993')]),
      gravacao('rem', 'Creep (2009 remaster)', 'Radiohead', [
        edicao('Pablo Honey', '2009'),
      ]),
      gravacao('vivo', 'Creep (live)', 'Radiohead'),
      gravacao('clipe', 'Creep', 'Radiohead', undefined, { video: true }),
      gravacao('tlc', 'Creep', 'TLC'),
    ])
    expect(ids(musicas)).toEqual(['orig', 'tlc'])
    expect(musicas[0]).toEqual({
      mbid: 'orig',
      nome: 'Creep',
      nomeSemAcentos: 'creep',
      artista: 'Radiohead',
      artistaMbid: 'Radiohead',
      album: 'Pablo Honey',
      albumMbid: 'rg-Pablo Honey',
      edicaoMbid: 'Pablo Honey-1993',
      gravacoes: ['col', 'orig', 'rem'],
    })
  })

  it('a regravação do próprio artista é outra linha, com a marca no nome', () => {
    const musicas = agruparMusicas([
      gravacao('tv', 'Love Story (Taylor’s Version)', 'Taylor'),
      gravacao('2008', 'Love Story', 'Taylor'),
    ])
    expect(musicas.map((m) => [m.nome, m.regravacao])).toEqual([
      ['Love Story (Taylor’s Version)', true],
      ['Love Story', undefined],
    ])
    expect(new Set(musicas.map(chaveDaMusica)).size).toBe(2)
    // O ♥ só guarda o nome, e ainda assim é a mesma música.
    const { nome, artistaMbid } = musicas[0]
    expect(chaveDaMusica({ nome, artistaMbid })).toBe(chaveDaMusica(musicas[0]))
  })

  it('a resposta gravada: "Karma Police" sai do OK Computer de 1997', () => {
    const [primeira] = agruparMusicas(
      karmaPolice.recordings as GravacaoDaBuscaMB[],
    ).filter((m) => m.artista === 'Radiohead')
    expect(primeira).toMatchObject({
      nome: 'Karma Police',
      album: 'OK Computer',
      albumMbid: 'b1392450-e666-3926-a536-22c65f834433',
      // A japonesa de 21 mai 1997, e não a canadense, que só tem o ano.
      edicaoMbid: '1834eae1-741b-3c03-9ca5-0df3decb43ea',
    })
  })
})

describe('ordenarMusicas (histórias 11 e 12)', () => {
  const consulta = (texto: string) => prepararConsulta(texto)!
  const musicas = agruparMusicas([
    gravacao('cover', 'Creep', 'Scala'),
    gravacao('tlc', 'Creep', 'TLC'),
    gravacao('radio', 'Creep', 'Radiohead'),
    gravacao('rainha', 'Creeping Up', 'Rainha'),
    gravacao('nada', 'Outra Coisa', 'Ninguém'),
  ])
  const escutas = new Map([
    ['cover', 90],
    ['tlc', 400],
    ['radio', 3000],
    ['rainha', 9000],
  ])

  it('nome igual antes, depois as mais ouvidas; o cover pouco ouvido some', () => {
    expect(ids(ordenarMusicas(consulta('creep'), musicas, escutas))).toEqual([
      'radio',
      'tlc',
      'rainha',
    ])
  })

  it('com o artista no texto, a dele aparece, por menos ouvida que seja', () => {
    expect(
      ids(ordenarMusicas(consulta('creep scala'), musicas, escutas)),
    ).toEqual(['cover'])
  })

  it('a famosa do índice também esconde os covers, mesmo fora da resposta', () => {
    const semRadiohead = musicas.filter((m) => m.mbid !== 'radio')
    expect(
      ids(
        ordenarMusicas(
          consulta('creep'),
          semRadiohead,
          new Map([...escutas, ['do-indice', 30000]]),
          [{ mbid: 'do-indice', nome: 'Creep', artistaMbid: 'Fiona' }],
        ),
      ),
    ).toEqual(['rainha'])
  })

  it('sem as escutas, vale a ordem do MusicBrainz e nada some', () => {
    expect(ids(ordenarMusicas(consulta('creep'), musicas, new Map()))).toEqual([
      'cover',
      'tlc',
      'radio',
      'rainha',
    ])
  })

  it('a regravação pouco ouvida não some por causa da original do mesmo artista', () => {
    const taylor = agruparMusicas([
      gravacao('2008', 'Love Story', 'Taylor'),
      gravacao('tv', 'Love Story (Taylor’s Version)', 'Taylor'),
    ])
    const ouvidas = new Map([
      ['2008', 9000],
      ['tv', 10],
    ])
    expect(
      ids(ordenarMusicas(consulta('love story'), taylor, ouvidas)),
    ).toEqual(['2008', 'tv'])
  })

  it('a regravação vem depois das originais, mesmo mais ouvida', () => {
    const taylor = agruparMusicas([
      gravacao('tv', 'Love Story (Taylor’s Version)', 'Taylor'),
      gravacao('2008', 'Love Story', 'Taylor'),
      gravacao('outra', 'Love Story Ends', 'Outra'),
    ])
    const ouvidas = new Map([
      ['tv', 900],
      ['2008', 500],
      ['outra', 100],
    ])
    expect(ids(ordenarMusicas(consulta('love sto'), taylor, ouvidas))).toEqual([
      '2008',
      'outra',
      'tv',
    ])
  })
})

describe('as músicas na camada local', () => {
  const doIndice = [
    { nome: 'Creep', artista: 'Radiohead', posicao: 5 },
    { nome: 'Creep', artista: 'TLC', posicao: 700 },
    { nome: 'Karma Police', artista: 'Radiohead', posicao: 40 },
  ].map((m, i) => ({
    ...m,
    mbid: `m${i}`,
    nomeSemAcentos: m.nome.toLowerCase(),
    chave: `${m.artista}|${m.nome}`,
    comArtista: true,
  }))
  const locais = (texto: string, usuario: typeof doIndice = []) =>
    ids(resultadosLocais(prepararConsulta(texto)!, usuario, doIndice))

  it('o artista junto do título desempata; só o artista lista as dele', () => {
    expect(locais('creep')).toEqual(['m0', 'm1'])
    expect(locais('creep tlc')).toEqual(['m1'])
    expect(locais('radiohead')).toEqual(['m0', 'm2'])
    // Tolera erro no título, não no artista ("creep" e "Creedence").
    expect(locais('crepe')).toEqual(['m0', 'm1'])
    expect(locais('radiohedd')).toEqual([])
  })

  it('a do usuário, em outra gravação, toma o lugar da do índice', () => {
    const minha = { ...doIndice[0], mbid: 'outra-gravacao' }
    expect(locais('creep', [minha])).toEqual(['outra-gravacao', 'm1'])
    // A mesma gravação com outra chave também é uma só linha.
    const deVarios = { ...doIndice[0], chave: 'varios|creep' }
    expect(locais('creep', [deVarios])).toEqual(['m0', 'm1'])
  })
})
