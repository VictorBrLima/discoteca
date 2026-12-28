import { describe, expect, it } from 'vitest'
import { prepararConsulta } from '../../src/dominio/busca'
import {
  artistaDoTexto,
  discosParaEscolher,
  ehOProcurado,
  porRelevancia,
  variar,
  type Achado,
  type TipoDoAchado,
} from '../../src/dominio/relevancia'

const achado = (
  tipo: TipoDoAchado,
  nome: string,
  resto: Partial<Achado> = {},
): Achado => ({ tipo, id: nome, nome, conhecido: true, ...resto })
const ordem = (texto: string, achados: Achado[]) =>
  porRelevancia(prepararConsulta(texto)!, achados).map(
    (a) => `${a.tipo}: ${a.nome}`,
  )

describe('a ordem por importância (0103)', () => {
  it('o nome igual vem antes do que só começa pelo texto', () => {
    expect(
      ordem('amarelo', [
        achado('artistas', 'Amarelo Manga', { posicao: 1 }),
        achado('musicas', 'AmarElo', { artista: 'Emicida' }),
        achado('albuns', 'AmarElo', { artista: 'Emicida' }),
      ]),
    ).toEqual([
      'albuns: AmarElo',
      'musicas: AmarElo',
      'artistas: Amarelo Manga',
    ])
  })

  it('com o mesmo nome, o artista vem antes do disco e da música', () => {
    expect(
      ordem('gorillaz', [
        achado('musicas', 'Gorillaz'),
        achado('albuns', 'Gorillaz', { posicao: 1 }),
        achado('artistas', 'Gorillaz', { posicao: 8 }),
      ])[0],
    ).toBe('artistas: Gorillaz')
  })

  it('o nome de um gênero traz a trilha antes dos discos com a palavra', () => {
    expect(
      ordem('samba', [
        achado('albuns', 'Samba esquema novo', { posicao: 10 }),
        achado('trilhas', 'Samba'),
      ])[0],
    ).toBe('trilhas: Samba')
  })

  it('o homônimo que ninguém daqui ouve não passa na frente do famoso', () => {
    expect(
      ordem('beat', [
        achado('artistas', 'Beat', { conhecido: false }),
        achado('artistas', 'Beatles', { posicao: 2 }),
      ]),
    ).toEqual(['artistas: Beatles', 'artistas: Beat'])
  })

  it('a história da pessoa adianta, mas não passa na frente do nome exato', () => {
    const rita = achado('artistas', 'Rita Lee', { doUsuario: true })
    expect(
      ordem('r', [achado('artistas', 'Radiohead', { posicao: 1 }), rita])[0],
    ).toBe('artistas: Rita Lee')
    expect(
      ordem('rita', [rita, achado('artistas', 'Rita', { posicao: 900 })])[0],
    ).toBe('artistas: Rita')
  })

  it('o que é do artista procurado vem antes de quem só tem a palavra, na ordem dada', () => {
    expect(
      ordem('emicida', [
        achado('listas', 'Só Emicida', { conhecido: false }),
        achado('trilhas', 'Rap nacional', { relacionado: 2 }),
        achado('albuns', 'AmarElo', { relacionado: 0 }),
        achado('musicas', 'Principia', { relacionado: 1 }),
        achado('artistas', 'Emicida'),
      ]),
    ).toEqual([
      'artistas: Emicida',
      'albuns: AmarElo',
      'musicas: Principia',
      'trilhas: Rap nacional',
      'listas: Só Emicida',
    ])
  })

  it('o nome com erro de digitação perde para o escrito certo', () => {
    expect(
      ordem('nirvana', [
        achado('artistas', 'Nirvanna', { posicao: 1 }),
        achado('artistas', 'Nirvana', { posicao: 30 }),
      ])[0],
    ).toBe('artistas: Nirvana')
  })

  it('o mesmo achado por dois caminhos aparece uma vez, no melhor lugar', () => {
    const lista = porRelevancia(prepararConsulta('emicida')!, [
      achado('albuns', 'AmarElo', { conhecido: false }),
      achado('albuns', 'AmarElo', { relacionado: 0 }),
    ])
    expect(lista).toHaveLength(1)
    expect(lista[0].relacionado).toBe(0)
  })

  it('o procurado é quem se chama assim ou começa pelo texto', () => {
    const consulta = prepararConsulta('lama')!
    expect(ehOProcurado(consulta, achado('albuns', 'Lamarr'))).toBe(true)
    expect(ehOProcurado(consulta, achado('albuns', 'Da lama ao caos'))).toBe(
      false,
    )
  })
})

describe('a variedade das sugestões', () => {
  const de = (tipo: TipoDoAchado, quantos: number) =>
    Array.from({ length: quantos }, (_, i) => achado(tipo, `${tipo} ${i}`))

  it('um tipo só não toma a lista, e a ordem não muda', () => {
    const tipos = variar([...de('artistas', 6), ...de('albuns', 2)], 5).map(
      (a) => a.tipo,
    )
    expect(tipos).toEqual([
      'artistas',
      'artistas',
      'artistas',
      'albuns',
      'albuns',
    ])
  })

  it('sem outros tipos, o mesmo enche a lista', () => {
    expect(variar(de('artistas', 6), 5)).toHaveLength(5)
  })
})

describe('os discos para escolher no registro (0110)', () => {
  const artistas = [
    { nome: 'Blur' },
    { nome: 'Blue' },
    { nome: 'Blue Öyster Cult' },
  ]
  const quem = (texto: string) =>
    artistaDoTexto(prepararConsulta(texto)!, artistas)

  it('o nome inteiro passa na frente do começo de outro nome', () => {
    expect(quem('blue')).toEqual({ artista: { nome: 'Blue' }, exato: true })
  })

  it('o começo do nome aponta alguém a partir de três letras', () => {
    expect(quem('bl')).toBeUndefined()
    expect(quem('blu')).toEqual({ artista: { nome: 'Blur' }, exato: false })
  })

  it('um nome só parecido não é o artista', () => {
    expect(quem('blurr')).toBeUndefined()
  })

  const disco = (mbid: string, nome: string, posicao?: number) => ({
    mbid,
    nome,
    posicao,
  })
  const ids = (texto: string, exato: boolean, limite = 8) =>
    discosParaEscolher(
      prepararConsulta(texto)!,
      [
        disco('famoso', 'Blue', 40),
        disco('dele-1', 'Blue', 90),
        disco('palavra', 'Kind of Blue', 60),
        disco('de fora', 'Blue'),
      ],
      [disco('dele-0', 'All Rise'), disco('dele-1', 'Blue')],
      { exato, limite },
    ).map((d) => d.mbid)

  it('com o nome do artista, só o disco famoso de nome igual vem antes dos dele', () => {
    expect(ids('blue', true)).toEqual([
      'famoso',
      'dele-0',
      'dele-1',
      'palavra',
      'de fora',
    ])
  })

  it('com o começo do nome, os discos que respondem pelo nome vêm antes', () => {
    expect(ids('blu', false)).toEqual([
      'famoso',
      'palavra',
      'dele-0',
      'dele-1',
      'de fora',
    ])
  })

  it('o limite corta os que vieram pelo nome, e não os do artista', () => {
    expect(ids('blue', true, 1)).toEqual(['famoso', 'dele-0', 'dele-1'])
  })
})
