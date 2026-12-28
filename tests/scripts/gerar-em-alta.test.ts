import { describe, expect, it } from 'vitest'
import {
  completoHoje,
  escolherGrupo,
  FALHAS_SEGUIDAS,
  gerarEmAlta,
  limparTitulo,
  PAISES,
  PASSADAS,
  PAUSA_MS,
  PRAZO_MS,
  primeiroArtista,
  type Dependencias,
  type EmAltaGerado,
  type EmAltaPorPais,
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
    gravar: async () => {},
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
    expect(emAlta.faltam).toBe(0)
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

  it('sem nada publicado, volta ao que faltou e falha sem gravar', async () => {
    const dep = rede(true)
    const gravados: EmAltaGerado[] = []
    dep.gravar = async (e) => void gravados.push(e)
    await expect(gerarEmAlta(dep)).rejects.toThrow('nenhum álbum foi achado')
    expect(dep.pedidosAoMb).toBe(FALHAS_SEGUIDAS * 4 * PASSADAS)
    expect(gravados).toEqual([])
  })
})

const ONTEM = '2026-12-22T09:00:00.000Z'

/** Um arquivo publicado com os discos `Disco 0`… de cada país. */
const publicado = (quantos: number): EmAltaPorPais => ({
  geradoEm: ONTEM,
  paises: PAISES.map(({ codigo, nome }) => ({
    codigo,
    nome,
    albuns: Array.from({ length: quantos }, (_, i) => ({
      posicao: i + 10,
      albumId: `rg-${i}`,
      titulo: `Disco ${i}`,
      artista: `Artista ${i}`,
      artistaId: `a-${i}`,
      grupos: [`g-${i}`],
    })),
  })),
})

/**
 * Oito discos em cada ranking. `mb` diz se o MusicBrainz responde, conforme
 * o minuto da geração; o relógio só anda nas esperas.
 */
function redeComRelogio(mb: (minuto: number) => boolean, semApple = '') {
  let ms = Date.parse('2026-12-23T09:00:00Z')
  const inicio = ms
  const procurados: string[] = []
  const gravados: EmAltaGerado[] = []
  const dep: Dependencias = {
    esperar: async (espera) => void (ms += espera),
    agora: () => new Date(ms),
    avisar: () => {},
    gravar: async (e) => void gravados.push(structuredClone(e)),
    obter: async (url) => {
      if (url.includes('apple.com'))
        return semApple && url.includes(`/${semApple}/`)
          ? new Response('', { status: 500 })
          : Response.json({
              feed: {
                results: Array.from({ length: 8 }, (_, i) => ({
                  name: `Disco ${i} (Deluxe Edition)`,
                  artistName: `Artista ${i}`,
                })),
              },
            })
      if (url.includes('wikidata.org')) throw new TypeError('fetch failed')
      const n = decodeURIComponent(url).match(/Disco (\d)/)![1]
      procurados.push(n)
      // Fora do ar, às vezes nem a conexão abre.
      if (!mb((ms - inicio) / 60_000)) throw new TypeError('fetch failed')
      return Response.json({
        'release-groups': [grupo(`novo-${n}`, `Disco ${n}`, `Artista ${n}`)],
      })
    },
  }
  return { dep, procurados, gravados, minutos: () => (ms - inicio) / 60_000 }
}

describe('com um arquivo já publicado (decisão 0106)', () => {
  it('procura só os discos novos e atualiza a posição dos outros', async () => {
    const { dep, procurados, gravados } = redeComRelogio(() => true)
    const emAlta = await gerarEmAlta(dep, publicado(6))
    expect(procurados).toEqual(['6', '7'])
    expect(emAlta.faltam).toBe(0)
    expect(emAlta.geradoEm > ONTEM).toBe(true)
    expect(emAlta.paises[0].albuns.map((a) => [a.posicao, a.albumId])).toEqual([
      ...Array.from({ length: 6 }, (_, i) => [i + 1, `rg-${i}`]),
      [7, 'novo-6'],
      [8, 'novo-7'],
    ])
    // Sem o Wikidata, ficam os grupos que já se conheciam.
    expect(emAlta.paises[0].albuns[0].grupos).toEqual(['g-0'])
    expect(gravados).toHaveLength(1)
  })

  it('com o MusicBrainz fora do ar, sai com os discos conhecidos e diz o que falta', async () => {
    const { dep, gravados } = redeComRelogio(() => false)
    const emAlta = await gerarEmAlta(dep, publicado(6))
    expect(emAlta.faltam).toBe(2)
    expect(emAlta.geradoEm > ONTEM).toBe(true)
    expect(emAlta.paises.map((p) => p.albuns.length)).toEqual([6, 6, 6, 6])
    expect(gravados).toHaveLength(PASSADAS)
  })

  it('grava o que tem e completa quando o MusicBrainz volta', async () => {
    const { dep, gravados } = redeComRelogio((minuto) => minuto > 4)
    await gerarEmAlta(dep, publicado(6))
    expect(gravados.map((g) => g.faltam)).toEqual([2, 0])
    expect(gravados[1].paises[0].albuns).toHaveLength(8)
  })

  it('fica com a lista e a data anteriores quando sobrariam poucos discos', async () => {
    const { dep } = redeComRelogio(() => false)
    const antes = publicado(8)
    // Só dois dos discos publicados continuam no ranking.
    for (const p of antes.paises)
      for (const a of p.albuns.slice(2)) a.titulo = `Saiu ${a.albumId}`
    const emAlta = await gerarEmAlta(dep, antes)
    expect(emAlta.paises).toEqual(antes.paises)
    expect(emAlta.geradoEm).toBe(ONTEM)
    expect(emAlta.faltam).toBe(6)
  })

  it('mantém o país cujo ranking não respondeu', async () => {
    const { dep } = redeComRelogio(() => true, 'br')
    const emAlta = await gerarEmAlta(dep, publicado(6))
    expect(emAlta.paises.map((p) => p.codigo)).toEqual(
      PAISES.map((p) => p.codigo),
    )
    expect(emAlta.paises[0].albuns).toEqual(publicado(6).paises[0].albuns)
    expect(emAlta.geradoEm).toBe(ONTEM)
    expect(emAlta.faltam).toBe(1)
  })

  it('não passa do prazo do workflow', async () => {
    const { dep, minutos } = redeComRelogio(() => false)
    const esperar = dep.esperar
    // Cada espera demora muito mais que o normal.
    dep.esperar = (ms) => esperar(ms === PAUSA_MS ? ms : ms * 20)
    await gerarEmAlta(dep, publicado(6))
    expect(minutos()).toBeLessThan(PRAZO_MS / 60_000 + 5)
  })
})

describe('completoHoje', () => {
  const agora = new Date('2026-12-24T01:00:00Z') // 22h do dia 23 em Brasília
  const de = (geradoEm: string, faltam?: number) => ({
    geradoEm,
    faltam,
    paises: [],
  })

  it('só é verdade para o arquivo do dia, em Brasília, sem nada faltando', () => {
    expect(completoHoje(de('2026-12-23T12:00:00Z', 0), agora)).toBe(true)
    expect(completoHoje(de('2026-12-23T12:00:00Z', 3), agora)).toBe(false)
    expect(completoHoje(de('2026-12-23T02:00:00Z', 0), agora)).toBe(false)
    expect(completoHoje(undefined, agora)).toBe(false)
  })
})
