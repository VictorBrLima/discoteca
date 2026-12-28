import { describe, expect, it } from 'vitest'
import {
  capaDaLoja,
  discografiaDaLoja,
  discoQueEntrou,
  discosDaLoja,
  edicaoDaLoja,
  ehDaLoja,
  faixasDaLoja,
  grupoDaLoja,
  idDaLoja,
  mesmaFaixa,
  mesmoTitulo,
  numeroNaLoja,
  perfisDoArtista,
  perfisNosLinks,
  perfisQueValem,
} from '../../src/dominio/loja'
import { discosDaDiscografia } from '../../src/dominio/discografia'
import { faixasDaEdicao } from '../../src/dominio/faixas'
import artistas from '../fixtures/apple/artistas-alberto-salgado.json'
import discos from '../fixtures/apple/discos-alberto-salgado.json'
import tutorial from '../fixtures/apple/disco-tutorial-de-ebo.json'

const PERFIS = [353309460, 1505372781]
const EBO = 1760245004

describe('o id de um disco da loja', () => {
  it('é um UUID que volta ao número da loja', () => {
    const id = idDaLoja('disco', EBO)
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
    expect(numeroNaLoja('disco', id)).toBe(EBO)
    expect(ehDaLoja(id)).toBe(true)
  })
  it('não se confunde com o de uma edição nem com um do MusicBrainz', () => {
    expect(numeroNaLoja('disco', idDaLoja('edicao', EBO))).toBeNull()
    expect(ehDaLoja('b1392450-e666-3926-a536-22c65f834433')).toBe(false)
  })
})

describe('quem é o artista na loja', () => {
  const pessoa = (artistId: number, artistName: string) => ({
    artistId,
    artistName,
  })
  it('dos três Alberto Salgado, os dois que têm discos', () => {
    const perfis = perfisDoArtista('Alberto Salgado', artistas.results)
    expect(perfis).toHaveLength(3)
    expect(perfisQueValem(perfis, discosDaLoja(discos.results))).toEqual(PERFIS)
  })
  it('nome parecido não vale, e mais de dois com discos também não', () => {
    expect(
      perfisDoArtista('Alberto Salgado', [pessoa(1, 'Alberto Segador')]),
    ).toEqual([])
    const disco = (artistaNumero: number) => ({
      numero: artistaNumero,
      titulo: 'Um disco',
      artistaNumero,
      artista: 'Marcia',
      faixas: 10,
    })
    expect(perfisQueValem([1, 2, 3], [disco(1), disco(2)])).toEqual([1, 2])
    expect(perfisQueValem([1, 2, 3], [1, 2, 3].map(disco))).toEqual([])
  })
  it('o link do MusicBrainz diz o perfil certo, menos o que deixou de valer', () => {
    const link = (resource: string, ended = false) => ({
      type: 'streaming',
      url: { resource },
      ended,
    })
    expect(
      perfisNosLinks([
        link('https://music.apple.com/br/artist/353309460'),
        link('https://itunes.apple.com/us/artist/id1505372781'),
        link('https://music.apple.com/br/artist/7', true),
        link('https://music.apple.com/br/album/99'),
      ]),
    ).toEqual(PERFIS)
  })
})

describe('os discos da loja', () => {
  const lidos = discosDaLoja(discos.results)
  it('ficam na ordem de lançamento, com o tipo, sem os de outros artistas', () => {
    const grupos = discografiaDaLoja(lidos, PERFIS).map(grupoDaLoja)
    expect(
      discosDaDiscografia(grupos).map((d) => [d.titulo, d.data, d.tipo]),
    ).toEqual([
      ['Além do Quintal', '2014-03-14', 'estudio'],
      ["Cabaça D'água", '2017-02-16', 'estudio'],
      [
        'Arigatô O Lá Lá o Lê Lê (feat. Takaaki Ohnishi & Valerinho Xavier)',
        '2020-03-28',
        'single',
      ],
      ['O Correio', '2021-06-10', 'single'],
      ['Tutorial de Ebó', '2024-08-01', 'estudio'],
    ])
  })
  it('a edição especial e o remaster ficam no disco mais antigo', () => {
    const disco = (numero: number, titulo: string, data: string) => ({
      numero,
      titulo,
      data,
      artistaNumero: 1,
      artista: 'X',
      faixas: 10,
    })
    expect(
      discografiaDaLoja(
        [
          disco(2, 'Quintal (Deluxe Edition)', '2020-01-01'),
          disco(1, 'Quintal', '2014-01-01'),
          disco(3, 'Quintal (Remasterizado)', '2022-01-01'),
          disco(4, 'Quintal (Ao Vivo)', '2016-01-01'),
        ],
        [1],
      ).map((d) => d.numero),
    ).toEqual([1, 4])
  })
  it('a edição leva ao disco no Apple Music, sem o país', () => {
    const ebo = lidos.find((d) => d.numero === EBO)!
    expect(edicaoDaLoja(ebo).relations).toEqual([
      {
        type: 'streaming',
        url: { resource: `https://geo.music.apple.com/album/${EBO}` },
      },
    ])
  })
  it('as faixas vêm em ordem, com a duração', () => {
    const [ebo] = discosDaLoja(tutorial.results)
    const [lado] = faixasDaEdicao(faixasDaLoja(ebo, tutorial.results))
    expect(lado.faixas).toHaveLength(10)
    expect(lado.faixas[0]).toMatchObject({
      titulo: 'Maracujá',
      numero: '1',
      duracao: 203801,
    })
  })
  it('a capa muda de tamanho pelo endereço', () => {
    expect(capaDaLoja('https://x.com/0.jpg/100x100bb.jpg', 500)).toBe(
      'https://x.com/0.jpg/500x500bb.jpg',
    )
  })
})

describe('o disco que entrou no MusicBrainz', () => {
  const mb = (id: string, titulo: string, tipo: 'estudio' | 'single') => ({
    id,
    titulo,
    tipo,
    data: null,
    ano: null,
  })
  it('é o de mesmo título; entre o álbum e o single, o álbum', () => {
    expect(
      discoQueEntrou({ titulo: 'Tutorial de Ebó', single: false }, [
        mb('s', 'Tutorial de ebó', 'single'),
        mb('a', 'Tutorial de Ebó', 'estudio'),
      ])?.id,
    ).toBe('a')
  })
  it('o single não vira o álbum de mesmo nome', () => {
    expect(
      discoQueEntrou({ titulo: 'Maracujá', single: true }, [
        mb('a', 'Maracujá', 'estudio'),
      ]),
    ).toBeNull()
  })
  it('na dúvida, nenhum', () => {
    expect(
      discoQueEntrou({ titulo: 'Quintal', single: false }, [
        mb('a', 'Quintal', 'estudio'),
        mb('b', 'Quintal', 'estudio'),
      ]),
    ).toBeNull()
    expect(
      discoQueEntrou({ titulo: 'Quintal', single: false }, [
        mb(idDaLoja('disco', 1), 'Quintal', 'estudio'),
      ]),
    ).toBeNull()
  })
  it('a faixa é achada mesmo sem o convidado no título', () => {
    const faixa = (gravacaoId: string, titulo: string, posicao: number) => ({
      faixaId: gravacaoId,
      gravacaoId,
      titulo,
      posicao,
      numero: String(posicao),
      duracao: null,
    })
    const lados = [
      {
        disco: 1,
        formato: null,
        faixas: [faixa('m', 'Maracujá', 1), faixa('o', 'Oyá Mulher', 4)],
      },
    ]
    expect(mesmaFaixa('Oyá Mulher (feat. Larissa Umaytá)', lados)).toEqual({
      gravacaoId: 'o',
      posicao: '1.4',
    })
    expect(mesmaFaixa('Outra', lados)).toBeNull()
  })
})

it('mesmoTitulo aceita a edição no nome e recusa outro disco', () => {
  expect(mesmoTitulo('OK Computer (Remastered)', 'OK Computer')).toBe(true)
  expect(mesmoTitulo('Pablo Honey', 'OK Computer')).toBe(false)
})
