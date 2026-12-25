import { describe, expect, it } from 'vitest'
import type { EdicaoMB } from '../../src/api/musicbrainz'
import {
  comCriticasDaComunidade,
  correcoesDoDisco,
  enderecoDaProva,
  foraDasTrilhas,
  paginasDoMusicBrainz,
  tagsDoTexto,
  textoNoDisco,
  trilhaCorrigida,
  type CorrecaoAceita,
} from '../../src/dominio/correcoes'
import { edicoesDoAlbum } from '../../src/dominio/edicoes'
import { escolherLinkDoBotao } from '../../src/dominio/spotify'
import type { Trilha } from '../../src/dominio/trilhas'

const LINK = 'https://open.spotify.com/album/1234567890123456789012'
const base = { id: 'c1', albumId: 'disco-1' }

describe('Correções da comunidade (decisão 0063)', () => {
  it('as tags perdem espaços e repetidas', () => {
    expect(tagsDoTexto(' rock,  art   rock ,Rock,, ')).toEqual([
      'rock',
      'art rock',
    ])
  })

  it('a prova é só um endereço https comum', () => {
    expect(enderecoDaProva(' https://exemplo.com/a?b=1 ')).toBe(
      'https://exemplo.com/a?b=1',
    )
    for (const ruim of [
      'javascript:alert(1)',
      'http://exemplo.com',
      'https://eu@exemplo.com',
      'https://localhost/x',
      'https://exemplo.com/a b',
      'exemplo.com',
      '',
    ])
      expect(enderecoDaProva(ruim)).toBeNull()
  })

  it('junta as aceitas por campo e descarta um link estranho', () => {
    const c = correcoesDoDisco([
      { ...base, campo: 'genero', valor: { nome: 'MPB' } },
      {
        ...base,
        campo: 'spotify',
        valor: { edicaoId: 'ed-1', edicao: 'Original', url: LINK },
      },
      {
        ...base,
        campo: 'spotify',
        valor: { edicaoId: 'ed-2', edicao: 'CD', url: 'https://mau.com' },
      },
    ])
    expect(c.genero).toBe('MPB')
    expect(c.links).toEqual([{ edicaoId: 'ed-1', url: LINK }])
  })

  it('a página do disco não conta a nota da crítica', () => {
    expect(
      textoNoDisco({
        campo: 'critica',
        valor: { fonte: 'Pitchfork', url: 'https://a.com', nota: '10/10' },
      }),
    ).toBe('Crítica de Pitchfork')
  })

  it('a crítica da comunidade entra na média, sem contar a fonte duas vezes', () => {
    const critica = {
      media: 4,
      quantasNaMedia: 1,
      fontes: [{ fonte: 'Pitchfork', nota: '8/10' }],
      premios: [],
    }
    expect(comCriticasDaComunidade(critica, [])).toBe(critica)
    expect(
      comCriticasDaComunidade(critica, [
        { fonte: 'pitchfork', url: 'https://p.com/a' },
        { fonte: 'Revista', url: 'https://r.com/b', nota: '10/10' },
      ]),
    ).toMatchObject({
      media: 4.5,
      quantasNaMedia: 2,
      fontes: [
        { fonte: 'Pitchfork', nota: '8/10', url: 'https://p.com/a' },
        { fonte: 'Revista', nota: '10/10' },
      ],
    })
  })

  it('uma nota sem escala não tira a do Wikidata da média', () => {
    expect(
      comCriticasDaComunidade(
        {
          media: 4,
          quantasNaMedia: 1,
          fontes: [{ fonte: 'AllMusic', nota: '4/5' }],
          premios: [],
        },
        [{ fonte: 'AllMusic', url: 'https://a.com/b', nota: '8' }],
      ),
    ).toMatchObject({ media: 4, fontes: [{ nota: '4/5' }] })
  })

  it('o disco corrigido sai da trilha dele, e só dela', () => {
    const disco = (albumId: string) => ({ albumId }) as Trilha['discos'][number]
    const trilha = (id: string): Trilha => ({
      id,
      nome: id,
      descricao: '',
      fontes: [],
      discos: [disco('disco-1'), disco('disco-2')],
    })
    const aceita: CorrecaoAceita = {
      ...base,
      campo: 'trilha',
      valor: { trilhaId: 'mpb', trilha: 'MPB' },
    }
    const fora = foraDasTrilhas([aceita])
    expect(
      trilhaCorrigida(trilha('mpb'), fora).discos.map((d) => d.albumId),
    ).toEqual(['disco-2'])
    const pop = trilha('pop')
    expect(trilhaCorrigida(pop, fora)).toBe(pop)
  })

  it('a edição original corrigida vence a data; uma que sumiu não conta', () => {
    const edicao = (id: string, date: string) =>
      ({ id, date, title: 'X', status: 'Official' }) as EdicaoMB
    const edicoes = [edicao('a', '1970-01-01'), edicao('b', '1971-05-02')]
    const original = (corrigida?: string) =>
      edicoesDoAlbum(edicoes, '1970-01-01', null, corrigida).original?.edicao.id
    expect(original()).toBe('a')
    expect(original('b')).toBe('b')
    expect(original('sumiu')).toBe('a')
  })

  it('o link corrigido vence o do MusicBrainz, e o colado vence os dois', () => {
    const exibida = {
      edicao: { id: 'a', title: 'X' } as EdicaoMB,
      marca: null,
      link: LINK.replace('1234', 'aaaa'),
    }
    const album = { exibida, original: exibida, maisAntigaComLink: exibida }
    expect(escolherLinkDoBotao({ ...album, corrigido: LINK })).toMatchObject({
      url: LINK,
      origem: 'comunidade',
    })
    const colado = LINK.replace('1234', 'bbbb')
    expect(
      escolherLinkDoBotao({ ...album, corrigido: LINK, colado })?.url,
    ).toBe(colado)
  })

  it('sem a edição, o MusicBrainz abre na página do disco', () => {
    expect(paginasDoMusicBrainz('d')).toHaveLength(2)
    expect(paginasDoMusicBrainz('d', 'e').map((p) => p.url)).toContain(
      'https://musicbrainz.org/release/e/cover-art',
    )
  })
})
