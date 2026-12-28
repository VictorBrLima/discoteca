import { describe, expect, it } from 'vitest'
import type { AlbumMB, EdicaoComFaixasMB } from '../../src/api/musicbrainz'
import {
  fichaDaEdicao,
  generosDoDisco,
  tagsDoDisco,
} from '../../src/dominio/fichaDoDisco'
import album from '../fixtures/musicbrainz/album-ok-computer.json'
import edicao from '../fixtures/musicbrainz/faixas-ok-computer.json'

describe('ficha do disco (decisão 0064)', () => {
  it('os quatro gêneros mais votados', () => {
    expect(generosDoDisco(album as AlbumMB)).toEqual([
      'alternative rock',
      'art rock',
      'rock',
      'post-britpop',
    ])
    expect(generosDoDisco({})).toEqual([])
  })

  it('das tags, só as que dizem como o disco soa, em português', () => {
    const tags = tagsDoDisco(album as AlbumMB)
    expect(tags).toEqual([
      'atmosférico',
      'frio',
      'existencial',
      'futurista',
      'solitário',
      'melancólico',
      'alienação',
      'ansioso',
    ])
    expect(
      tagsDoDisco({
        genres: [{ name: 'instrumental', count: 1 }],
        tags: [
          { name: 'instrumental', count: 1 },
          { name: 'constructor', count: 5 },
          { name: 'sad', count: 0 },
          { name: 'melancholy', count: 2 },
          { name: 'melancholic', count: 1 },
        ],
      }),
    ).toEqual(['melancólico'])
  })

  it('a gravadora e os créditos da edição, na ordem em que o disco se faz', () => {
    const ficha = fichaDaEdicao(edicao as EdicaoComFaixasMB)
    expect(ficha.gravadoras).toEqual(['EMI'])
    expect(
      ficha.creditos.map((c) => [c.rotulo, c.artistas.map((a) => a.nome)]),
    ).toEqual([
      ['Produção', ['Nigel Godrich', 'Radiohead']],
      ['Arranjos', ['Radiohead']],
      ['Regência', ['Nick Ingman']],
      ['Masterização', ['Chris Blair']],
      ['Arte da capa', ['Stanley Donwood']],
    ])
  })

  it('sem gravadora, é independente; sem dados, tudo vazio', () => {
    const base = { id: '1', title: 'X', media: [] }
    expect(fichaDaEdicao(base)).toEqual({ gravadoras: [], creditos: [] })
    expect(
      fichaDaEdicao({
        ...base,
        'label-info': [
          {
            label: {
              id: '157afde4-4bf5-4039-8ad2-5a15acc85176',
              name: '[no label]',
            },
          },
          { label: null },
        ],
      }).gravadoras,
    ).toEqual(['Independente'])
  })
})
