import { describe, expect, it } from 'vitest'
import type { Escuta, RetratoDeAlbum } from '../../src/dados/banco'
import type { DiscoDaBiblioteca } from '../../src/dominio/biblioteca'
import {
  artistasFavoritos,
  artistasMaisOuvidos,
  discosOuvidos,
  generosFavoritos,
  moverNaLista,
  numerosDoPerfil,
  vitrine,
  vitrineValida,
} from '../../src/dominio/perfil'

const retrato = (
  albumId: string,
  artistaId = 'rh',
  artista = 'Radiohead',
): RetratoDeAlbum => ({
  albumId,
  titulo: `Disco ${albumId}`,
  artista,
  artistaId,
  ano: 1997,
})
const escuta = (
  albumId: string,
  data: string,
  extra: Partial<Escuta> = {},
  artistaId = 'rh',
  artista = 'Radiohead',
): Escuta => ({
  id: `${albumId}-${data}`,
  albumId,
  data,
  retrato: retrato(albumId, artistaId, artista),
  criadoEm: data,
  alteradoEm: data,
  ...extra,
})
const disco = (
  albumId: string,
  nota: number | undefined,
  data: string,
  artistaId = 'rh',
  artista = 'Radiohead',
): DiscoDaBiblioteca => ({
  retrato: retrato(albumId, artistaId, artista),
  situacao: 'ouvido',
  favorito: false,
  nota,
  ultimaEscuta: escuta(albumId, data, {}, artistaId, artista),
})

describe('Perfil: números (Fase 2)', () => {
  it('conta discos distintos, escutas, resenhas, completos e favoritas', () => {
    const escutas = [
      escuta('a', '2026-01-01', { resenha: 'Bom.' }),
      escuta('a', '2026-02-01'),
      escuta('b', '2026-03-01', { resenha: '   ' }),
    ]
    expect(numerosDoPerfil(escutas, 2, 7)).toEqual({
      discosOuvidos: 2,
      escutas: 3,
      resenhas: 1,
      artistasCompletos: 2,
      faixasFavoritas: 7,
    })
  })
})

describe('Perfil: artistas favoritos', () => {
  it('pede 2 discos ouvidos e uma nota', () => {
    const favoritos = artistasFavoritos([
      disco('a', 5, '2026-01-01', 'um', 'Um'),
      disco('b', undefined, '2026-01-02', 'dois', 'Dois'),
      disco('c', undefined, '2026-01-03', 'dois', 'Dois'),
    ])
    expect(favoritos).toEqual([])
  })

  it('soma 0,25 por disco além do segundo e desempata pelo mais recente', () => {
    const favoritos = artistasFavoritos([
      // Média 4 com 4 discos: 4,5.
      ...['a', 'b', 'c', 'd'].map((id) =>
        disco(id, 4, '2025-01-01', 'muitos', 'Muitos'),
      ),
      // Média 4,5 com 2 discos, ouvido antes: 4,5.
      disco('e', 4.5, '2024-01-01', 'antigo', 'Antigo'),
      disco('f', 4.5, '2024-01-02', 'antigo', 'Antigo'),
      // Média 5 com 2 discos: 5.
      disco('g', 5, '2023-01-01', 'topo', 'Topo'),
      disco('h', undefined, '2023-01-01', 'topo', 'Topo'),
    ])
    expect(favoritos.map((f) => [f.nome, f.pontuacao])).toEqual([
      ['Topo', 5],
      ['Muitos', 4.5],
      ['Antigo', 4.5],
    ])
    expect(favoritos[1].discosOuvidos).toBe(4)
  })

  it('um disco de vários conta também para quem o tem na jornada (0057)', () => {
    const favoritos = artistasFavoritos(
      [
        disco('a', 5, '2026-01-01', 'emicida', 'Emicida'),
        disco('b', 4, '2026-01-02', 'capicua', 'Capicua & Emicida'),
        disco('c', 3, '2026-01-03', 'capicua', 'Capicua'),
        disco('d', 1, '2026-01-04', 'varios', 'Vários'),
      ],
      [
        {
          artistaId: 'emicida',
          nome: 'Emicida',
          guardados: [
            { id: 'a', tipo: 'estudio' },
            { id: 'b', tipo: 'estudio' },
            // Coletânea não entra em modo nenhum da jornada.
            { id: 'd', tipo: 'coletanea' },
          ],
        },
      ],
    )
    expect(favoritos.map((f) => [f.artistaId, f.media])).toEqual([
      ['emicida', 4.5],
      ['capicua', 3.5],
    ])
  })

  it('o bônus para em +1', () => {
    const discos = 'abcdefgh'.split('').map((id) => disco(id, 3, '2026-01-01'))
    expect(artistasFavoritos(discos)[0].pontuacao).toBe(4)
  })
})

describe('Perfil: gêneros favoritos', () => {
  it('pesa pelos discos ouvidos e pelos votos relativos do artista', () => {
    const artistas = artistasMaisOuvidos([
      escuta('a', '2026-01-01', {}, 'um', 'Um'),
      escuta('b', '2026-01-02', {}, 'um', 'Um'),
      escuta('c', '2026-01-03', {}, 'dois', 'Dois'),
    ])
    expect(artistas.map((a) => [a.nome, a.discosOuvidos])).toEqual([
      ['Um', 2],
      ['Dois', 1],
    ])
    const generos = generosFavoritos(
      artistas,
      new Map([
        [
          'um',
          [
            { name: 'rock', count: 10 },
            { name: 'jazz', count: 5 },
          ],
        ],
        ['dois', [{ name: 'jazz', count: 3 }]],
      ]),
    )
    // rock: 2 × 10/10 = 2; jazz: 2 × 5/10 + 1 × 3/3 = 2. Empate: pelo nome.
    expect(generos.map((g) => [g.nome, g.peso, g.relativo])).toEqual([
      ['jazz', 2, 1],
      ['rock', 2, 1],
    ])
  })

  it('ignora artistas sem gênero e gêneros sem voto', () => {
    const generos = generosFavoritos(
      [{ artistaId: 'um', nome: 'Um', discosOuvidos: 3 }],
      new Map([['um', [{ name: 'pop', count: 0 }]]]),
    )
    expect(generos).toEqual([])
  })
})

describe('Perfil: vitrine', () => {
  const ouvidos = discosOuvidos([
    escuta('a', '2026-01-01'),
    escuta('b', '2026-03-01'),
    escuta('a', '2026-05-01'),
  ])

  it('os ouvidos vêm do mais recente, sem repetir', () => {
    expect(ouvidos.map((r) => r.albumId)).toEqual(['a', 'b'])
  })

  it('no mesmo dia, vale a escuta registrada por último', () => {
    const mesmoDia = discosOuvidos([
      escuta('a', '2026-07-01', { criadoEm: '2026-07-01T10:00:00Z' }),
      escuta('b', '2026-07-01', { criadoEm: '2026-07-01T20:00:00Z' }),
    ])
    expect(mesmoDia.map((r) => r.albumId)).toEqual(['b', 'a'])
  })

  it('mantém a ordem guardada e tira o que deixou de ter escuta', () => {
    expect(vitrine(['b', 'sumiu', 'a'], ouvidos).map((r) => r.albumId)).toEqual(
      ['b', 'a'],
    )
  })

  it('valida o que vem do backup', () => {
    expect(vitrineValida(['a', 'b'])).toBe(true)
    expect(vitrineValida(['a', 'a'])).toBe(false)
    expect(vitrineValida(['a', 'b', 'c', 'd', 'e', 'f'])).toBe(false)
    expect(vitrineValida('a')).toBe(false)
    expect(vitrineValida([''])).toBe(false)
  })

  it('move um item para cima e para baixo, sem sair das pontas', () => {
    expect(moverNaLista(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(moverNaLista(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
    expect(moverNaLista(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })
})
