import { describe, expect, it } from 'vitest'
import { biografiaDoTexto } from '../../src/dominio/biografia'
import emPortugues from '../fixtures/wikipedia/bio-radiohead-pt.json'
import emIngles from '../fixtures/wikipedia/bio-radiohead-en.json'

const pt = () => biografiaDoTexto(emPortugues.query.pages[0].extract)
const en = () => biografiaDoTexto(emIngles.query.pages[0].extract)

describe('biografiaDoTexto', () => {
  it('a introdução é o texto antes do primeiro título', () => {
    const { introducao } = pt()
    expect(introducao[0]).toMatch(/^Radiohead é uma banda britânica/)
    expect(introducao.join('\n')).not.toMatch(/==/)
  })

  it('as seções guardam o título e o nível, na ordem do artigo', () => {
    const { secoes } = pt()
    expect(secoes.slice(0, 3).map((s) => [s.nivel, s.titulo])).toEqual([
      [2, 'História'],
      [3, 'Formação e primeiros anos (1985-1991)'],
      [3, 'Pablo Honey, The Bends e o sucesso (1992-1995)'],
    ])
    expect(secoes[1].paragrafos[0].length).toBeGreaterThan(100)
  })

  it('tira referências, links externos e a discografia, com as subseções delas', () => {
    const titulos = pt().secoes.map((s) => s.titulo)
    for (const fora of [
      'Referências',
      'Ligações externas',
      'Discografia',
      'Álbuns de estúdio',
    ])
      expect(titulos).not.toContain(fora)
    expect(titulos).toContain('Membros')

    const tituloEn = en().secoes.map((s) => s.titulo)
    for (const fora of [
      'Discography',
      'See also',
      'Notes',
      'References',
      'Sources',
      'Further reading',
      'External links',
    ])
      expect(tituloEn).not.toContain(fora)
    expect(tituloEn).toContain('Band members')
  })

  it('tira seção sem texto, mas guarda o título que só abre subseções', () => {
    const titulos = pt().secoes.map((s) => s.titulo)
    // "Cronologia de integrantes" é um gráfico no artigo: no texto, só o título.
    expect(titulos).not.toContain('Cronologia de integrantes')
    // "Estilo" não tem texto próprio, mas abre "Influências musicais".
    expect(titulos).toContain('Estilo')
    expect(titulos).toContain('Influências musicais')
  })

  it('texto vazio ou só com títulos não dá nada', () => {
    expect(biografiaDoTexto('')).toEqual({ introducao: [], secoes: [] })
    expect(
      biografiaDoTexto('\n\n== Referências ==\n\n== Ligações externas ==\n'),
    ).toEqual({ introducao: [], secoes: [] })
  })

  it('cada linha de texto é um parágrafo; linhas em branco somem', () => {
    expect(
      biografiaDoTexto('Primeiro.\nSegundo.\n\n\n== Seção ==\nTerceiro.\n'),
    ).toEqual({
      introducao: ['Primeiro.', 'Segundo.'],
      secoes: [{ titulo: 'Seção', nivel: 2, paragrafos: ['Terceiro.'] }],
    })
  })
})
