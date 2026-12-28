import { describe, expect, it } from 'vitest'
import {
  escolherGrupo,
  FALHAS_SEGUIDAS,
  gerarEmAlta,
  limparTitulo,
  PAISES,
  primeiroArtista,
  type Dependencias,
} from '../../scripts/em-alta/gerar'

describe('nomes da Apple', () => {
  it('tira o EP, o single e as edições do título', () => {
    expect(limparTitulo('GNX - EP')).toBe('GNX')
    expect(limparTitulo('Short n’ Sweet (Deluxe Edition)')).toBe(
      'Short n’ Sweet',
    )
    expect(limparTitulo('Caju (Ao Vivo)')).toBe('Caju')
    expect(limparTitulo('Hit Me Hard and Soft')).toBe('Hit Me Hard and Soft')
  })

  it('fica com o primeiro artista do crédito', () => {
    expect(primeiroArtista('Henrique & Juliano')).toBe('Henrique')
    expect(primeiroArtista('Liniker')).toBe('Liniker')
    expect(primeiroArtista('Bad Bunny, Tainy')).toBe('Bad Bunny')
  })
})

const grupo = (id: string, title: string, artista: string, data = '2024') => ({
  id,
  title,
  'first-release-date': data,
  'artist-credit': [
    { name: artista, artist: { id: `a-${artista}`, name: artista } },
  ],
})

describe('escolherGrupo', () => {
  it('quer o mesmo título e artista, e o lançado primeiro', () => {
    const grupos = [
      grupo('outro', 'Caju', 'Outra Pessoa'),
      grupo('novo', 'Caju', 'Liniker', '2025'),
      grupo('certo', 'Caju', 'Liniker', '2024-08'),
    ]
    expect(escolherGrupo(grupos, 'Caju (Deluxe)', 'Liniker')?.id).toBe('certo')
    expect(escolherGrupo(grupos, 'Indigo Borboleta', 'Liniker')).toBeUndefined()
  })

  it('acha a dupla pelo nome inteiro do crédito', () => {
    const dupla = {
      id: 'dupla',
      title: 'Manifesto Musical',
      'artist-credit': [
        {
          name: 'Henrique & Juliano',
          artist: { id: 'hj', name: 'Henrique & Juliano' },
        },
      ],
    }
    expect(
      escolherGrupo([dupla], 'Manifesto Musical', 'Henrique & Juliano')?.id,
    ).toBe('dupla')
  })
})

/** A Apple devolve dois álbuns por país; o MusicBrainz acha só o primeiro. */
function rede(mbFalha = false): Dependencias & { pedidosAoMb: number } {
  const dep = {
    pedidosAoMb: 0,
    esperar: async () => {},
    agora: () => new Date('2026-12-23T09:00:00Z'),
    avisar: () => {},
    obter: async (url: string) => {
      if (url.includes('apple.com'))
        return Response.json({
          feed: {
            results: mbFalha
              ? Array.from({ length: 6 }, (_, i) => ({
                  name: `Disco ${i}`,
                  artistName: 'Alguém',
                }))
              : [
                  { name: 'Caju - EP', artistName: 'Liniker' },
                  { name: 'Sem Par', artistName: 'Ninguém' },
                ],
          },
        })
      if (url.includes('wikidata.org'))
        return Response.json({
          results: {
            bindings: [
              { mbid: { value: 'a-Liniker' }, grupo: { value: 'g-1' } },
            ],
          },
        })
      dep.pedidosAoMb++
      if (mbFalha) return new Response('ocupado', { status: 503 })
      return Response.json({
        'release-groups': url.includes('Caju')
          ? [grupo('rg-caju', 'Caju', 'Liniker')]
          : [],
      })
    },
  }
  return dep
}

describe('gerarEmAlta', () => {
  it('monta cada país com a posição da Apple e consulta cada álbum uma vez só', async () => {
    const dep = rede()
    const emAlta = await gerarEmAlta(dep)
    expect(emAlta.geradoEm).toBe('2026-12-23T09:00:00.000Z')
    expect(emAlta.paises.map((p) => p.codigo)).toEqual(
      PAISES.map((p) => p.codigo),
    )
    expect(emAlta.paises[0].albuns).toEqual([
      {
        posicao: 1,
        albumId: 'rg-caju',
        titulo: 'Caju',
        artista: 'Liniker',
        artistaId: 'a-Liniker',
        // Para a lista ter um disco por artista ou grupo (0098).
        grupos: ['g-1'],
      },
    ])
    // Dois álbuns, repetidos nos quatro países: dois pedidos ao MusicBrainz.
    expect(dep.pedidosAoMb).toBe(2)
  })

  it('para quando o MusicBrainz não responde', async () => {
    const dep = rede(true)
    await expect(gerarEmAlta(dep)).rejects.toThrow(
      'o MusicBrainz não está respondendo',
    )
    expect(dep.pedidosAoMb).toBe(FALHAS_SEGUIDAS * 4)
  })
})
