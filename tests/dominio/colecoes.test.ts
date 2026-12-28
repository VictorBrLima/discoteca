import { describe, expect, it } from 'vitest'
import type { EdicaoComFaixasMB } from '../../src/api/musicbrainz'
import type { RetratoDeFaixa } from '../../src/dados/banco'
import {
  acharFaixa,
  capasDoMosaico,
  conferirNomeDaLista,
  faixasParaGuardar,
  faixasPorArtista,
  itensDaMusica,
  listasEmOrdem,
  textoParaCopiar,
} from '../../src/dominio/colecoes'
import { faixasDaEdicao } from '../../src/dominio/faixas'
import { chaveDaMusica } from '../../src/dominio/musicas'
import oknotok from '../fixtures/musicbrainz/faixas-ok-computer-oknotok.json'

/** O que cada teste muda numa faixa guardada; o resto tem um valor comum. */
interface Dados {
  artista?: string
  artistaId?: string
  album?: string
  ano?: number | null
  data?: string | null
  posicao?: string
}

const guardada = (titulo: string, dados: Dados = {}) => {
  const { artista = 'Radiohead', album = 'OK Computer' } = dados
  const { ano = 1997, posicao = '1.1' } = dados
  const retrato: RetratoDeFaixa = {
    titulo,
    posicao,
    album: {
      albumId: album,
      titulo: album,
      artista,
      artistaId: dados.artistaId ?? artista,
      ano,
      ...('data' in dados && { data: dados.data }),
    },
  }
  return { retrato }
}

const titulos = (faixas: ReturnType<typeof guardada>[]) =>
  faixasPorArtista(faixas).flatMap((a) => a.faixas.map((f) => f.retrato.titulo))

describe('faixasPorArtista (história 76)', () => {
  it('agrupa por artista, em ordem alfabética sem contar acentos e caixa', () => {
    const grupos = faixasPorArtista([
      guardada('Teardrop', { artista: 'Massive Attack' }),
      guardada('Águas de Março', { artista: 'Elis Regina' }),
      guardada('Jóga', { artista: 'Björk' }),
      guardada('Construção', { artista: 'Édith' }),
      guardada('Angel', { artista: 'Massive Attack', posicao: '1.2' }),
      guardada('Midnight City', { artista: 'blur' }),
    ])
    expect(grupos.map((g) => g.artista)).toEqual([
      'Björk',
      'blur',
      'Édith',
      'Elis Regina',
      'Massive Attack',
    ])
    expect(grupos.at(-1)?.faixas).toHaveLength(2)
  })

  it('dois artistas com o mesmo nome ficam em grupos separados', () => {
    const grupos = faixasPorArtista([
      guardada('Lithium', { artista: 'Nirvana', artistaId: 'seattle' }),
      guardada('Rainbow Chaser', { artista: 'Nirvana', artistaId: 'londres' }),
      guardada('Polly', { artista: 'Nirvana', artistaId: 'seattle' }),
    ])
    expect(grupos.map((g) => g.faixas.length).sort()).toEqual([1, 2])
  })

  it('dentro do artista, pela data de lançamento do álbum', () => {
    expect(
      titulos([
        guardada('Reckoner', {
          album: 'In Rainbows',
          ano: 2007,
          data: '2007-10-10',
        }),
        guardada('Creep', {
          album: 'Pablo Honey',
          ano: 1993,
          data: '1993-02-22',
        }),
        guardada('Let Down', { data: '1997-06-16' }),
      ]),
    ).toEqual(['Creep', 'Let Down', 'Reckoner'])
  })

  it('dois discos do mesmo ano ficam na ordem da data, não do título', () => {
    expect(
      titulos([
        guardada('Sabotage', { album: 'A', ano: 1994, data: '1994-11-01' }),
        guardada('Hey Boy', { album: 'B', ano: 1994, data: '1994-03-01' }),
      ]),
    ).toEqual(['Hey Boy', 'Sabotage'])
  })

  it('um registro sem a data completa vale pelo ano; sem ano, vai ao fim', () => {
    expect(
      titulos([
        guardada('Sem ano', { album: 'A', ano: null }),
        guardada('De 2000', { album: 'B', ano: 2000, data: '2000-10-02' }),
        guardada('Só o ano', { album: 'C', ano: 1997 }),
        guardada('Data nula', { album: 'D', ano: null, data: null }),
      ]),
    ).toEqual(['Só o ano', 'De 2000', 'Sem ano', 'Data nula'])
  })

  it('no álbum, pela posição em números: a 10 depois da 2, o disco 2 no fim', () => {
    expect(
      titulos([
        guardada('disco 2, faixa 1', { posicao: '2.1' }),
        guardada('faixa 10', { posicao: '1.10' }),
        guardada('faixa 2', { posicao: '1.2' }),
        guardada('disco 10', { posicao: '10.1' }),
      ]),
    ).toEqual(['faixa 2', 'faixa 10', 'disco 2, faixa 1', 'disco 10'])
  })

  it('dois discos da mesma data não misturam as faixas', () => {
    const data = '1991-09-17'
    expect(
      titulos([
        guardada('II, 1', { album: 'Illusion II', data, posicao: '1.1' }),
        guardada('I, 2', { album: 'Illusion I', data, posicao: '1.2' }),
        guardada('I, 1', { album: 'Illusion I', data, posicao: '1.1' }),
        guardada('II, 2', { album: 'Illusion II', data, posicao: '1.2' }),
      ]),
    ).toEqual(['I, 1', 'I, 2', 'II, 1', 'II, 2'])
  })

  it('não muda a lista recebida', () => {
    const faixas = [
      guardada('b', { posicao: '1.2' }),
      guardada('a', { posicao: '1.1' }),
    ]
    faixasPorArtista(faixas)
    expect(faixas.map((f) => f.retrato.titulo)).toEqual(['b', 'a'])
  })
})

describe('textoParaCopiar (história 77)', () => {
  it('na resposta gravada, os dois discos saem na ordem do álbum', () => {
    const favoritas = faixasDaEdicao(oknotok as unknown as EdicaoComFaixasMB)
      .flatMap(({ disco, faixas }) =>
        faixas.map((f) =>
          guardada(f.titulo, { posicao: `${disco}.${f.posicao}` }),
        ),
      )
      .filter(({ retrato }) =>
        ['Lift', 'Lucky', 'Palo Alto', 'Airbag', 'Pearly*'].includes(
          retrato.titulo,
        ),
      )
      .reverse()
    const [radiohead] = faixasPorArtista(favoritas)
    expect(textoParaCopiar(radiohead.faixas)).toBe(
      [
        'Radiohead — Airbag',
        'Radiohead — Lucky',
        'Radiohead — Lift',
        'Radiohead — Pearly*',
        'Radiohead — Palo Alto',
      ].join('\n'),
    )
  })

  it('uma faixa por linha, "Artista — Faixa", na ordem recebida', () => {
    expect(
      textoParaCopiar([
        guardada('Let Down'),
        guardada('Jóga', { artista: 'Björk' }),
      ]),
    ).toBe('Radiohead — Let Down\nBjörk — Jóga')
  })

  it('sem faixas, o texto é vazio', () => {
    expect(textoParaCopiar([])).toBe('')
  })
})

describe('listasEmOrdem', () => {
  it('em ordem alfabética sem contar acentos; nome igual, a mais antiga antes', () => {
    const lista = (id: string, nome: string, criadoEm: string) => ({
      id,
      nome,
      criadoEm,
      alteradoEm: criadoEm,
    })
    expect(
      listasEmOrdem([
        lista('1', 'viagem', '2026-12-01'),
        lista('2', 'Água', '2026-12-03'),
        lista('3', 'Agua', '2026-12-02'),
        lista('4', 'Calmas', '2026-12-04'),
      ]).map((l) => l.id),
    ).toEqual(['3', '2', '4', '1'])
  })
})

describe('conferirNomeDaLista (decisão 0025)', () => {
  it('tira os espaços das pontas', () => {
    expect(conferirNomeDaLista('  Para correr ')).toEqual({
      nome: 'Para correr',
    })
  })

  it('recusa nome vazio ou só de espaços', () => {
    for (const texto of ['', '   ', '\n\t'])
      expect(conferirNomeDaLista(texto)).toEqual({ recusa: 'vazio' })
  })

  it('aceita 60 caracteres, contando cada emoji como um, e recusa 61', () => {
    const sessenta = '🎧'.repeat(60)
    expect(conferirNomeDaLista(` ${sessenta} `)).toEqual({ nome: sessenta })
    expect(conferirNomeDaLista('a'.repeat(61))).toEqual({ recusa: 'longo' })
  })
})

describe('pôr uma música da busca na lista (decisão 0088)', () => {
  const { album } = guardada('').retrato
  const faixas = faixasParaGuardar(
    album,
    'oknotok',
    faixasDaEdicao(oknotok as EdicaoComFaixasMB),
  )

  it('a posição traz o disco e a faixa da edição', () => {
    expect(faixas[0]!.retrato).toEqual({
      titulo: 'Airbag',
      posicao: '1.1',
      album,
    })
    expect(
      faixas.find((f) => f.retrato.titulo === 'Lift')!.retrato.posicao,
    ).toMatch(/^2\./)
  })

  it('acha pela gravação e, com outra gravação, pelo título', () => {
    const lift = faixas.find((f) => f.retrato.titulo === 'Lift')!
    expect(
      acharFaixa({ gravacaoId: lift.gravacaoId, titulo: 'x' }, faixas),
    ).toBe(lift)
    expect(acharFaixa({ gravacaoId: 'outra', titulo: 'LIFT' }, faixas)).toBe(
      lift,
    )
    expect(
      acharFaixa({ gravacaoId: 'outra', titulo: 'Creep' }, faixas),
    ).toBeUndefined()
  })

  it('a mesma música em outra gravação já está na lista; a de outro artista, não', () => {
    const item = {
      id: '1',
      listaId: 'l',
      criadoEm: '2026-12-28T10:00:00.000Z',
      ...faixas[0]!,
    }
    const da = (artistaMbid: string) => ({
      gravacaoId: 'outra',
      chave: chaveDaMusica({ nome: 'Airbag (Remastered)', artistaMbid }),
    })
    expect(itensDaMusica([item], da('Radiohead'))).toEqual([item])
    expect(itensDaMusica([item], da('Outro'))).toEqual([])
  })

  it('o mosaico tem quatro capas ou uma', () => {
    expect(capasDoMosaico([album, album, album])).toHaveLength(1)
    expect(capasDoMosaico(Array(6).fill(album))).toHaveLength(4)
    expect(capasDoMosaico([])).toEqual([])
  })
})
