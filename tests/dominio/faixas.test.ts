import { describe, expect, it } from 'vitest'
import okComputer from '../fixtures/musicbrainz/faixas-ok-computer.json'
import { faixasDaEdicao } from '../../src/dominio/faixas'
import type { EdicaoComFaixasMB, FaixaMB } from '../../src/api/musicbrainz'

const faixa = (n: number, gravacao: string): FaixaMB => ({
  id: `faixa-${gravacao}`,
  number: String(n),
  position: n,
  title: `Faixa ${n}`,
  length: null,
  recording: { id: gravacao, title: `Faixa ${n}` },
})

describe('faixasDaEdicao', () => {
  it('OK Computer: 12 faixas no disco 1, com o ID da gravação', () => {
    const discos = faixasDaEdicao(okComputer as EdicaoComFaixasMB)
    expect(discos).toHaveLength(1)
    expect(discos[0].disco).toBe(1)
    expect(discos[0].formato).toBe('CD')
    expect(discos[0].faixas).toHaveLength(12)
    expect(discos[0].faixas[0]).toEqual({
      faixaId: 'ff7733a6-6903-3e2e-b683-6dbbb0f59ec6',
      gravacaoId: '4a7fea2e-545b-4c63-bc9a-9943cc3a29d7',
      numero: '1',
      posicao: 1,
      titulo: 'Airbag',
      duracao: 284400,
    })
    expect(discos[0].faixas.at(-1)).toMatchObject({
      gravacaoId: '610c0012-6eb4-42a0-b759-3a2532ce0f15',
      titulo: 'The Tourist',
    })
  })

  it('separa os discos pela posição da mídia e mantém a ordem das faixas', () => {
    const edicao: EdicaoComFaixasMB = {
      id: 'duplo',
      title: 'Duplo',
      media: [
        { position: 2, format: null, tracks: [faixa(1, 'c')] },
        { position: 1, format: 'CD', tracks: [faixa(2, 'b'), faixa(1, 'a')] },
      ],
    }
    const discos = faixasDaEdicao(edicao)
    expect(discos.map((d) => d.disco)).toEqual([1, 2])
    expect(discos[0].faixas.map((f) => f.gravacaoId)).toEqual(['a', 'b'])
    expect(discos[1].formato).toBeNull()
  })

  it('sem mídias, não há faixas', () => {
    expect(faixasDaEdicao({ id: 'x', title: 'X', media: [] })).toEqual([])
  })
})
