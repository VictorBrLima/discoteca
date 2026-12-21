import { describe, expect, it } from 'vitest'
import {
  comecoDaParte,
  contextoDoEstudo,
  estudoDoTexto,
} from '../../src/dominio/estudo'
import okComputer from '../fixtures/wikipedia/estudo-ok-computer.json'

const artigo = (...titulos: string[]) =>
  [
    'Introdução.',
    ...titulos.flatMap((t) => [`== ${t} ==`, `Texto de ${t}.`]),
  ].join('\n')
/** Parte → títulos das seções do artigo que caíram nela. */
const partes = (texto: string) =>
  Object.fromEntries(
    estudoDoTexto(texto).partes.map((p) => [
      p.id,
      p.secoes.map((s) => s.titulo),
    ]),
  )

describe('estudoDoTexto (histórias 61 e 63)', () => {
  it('títulos em português caem na parte certa, sem contar acento e pelo início', () => {
    expect(
      partes(
        artigo(
          'Antecedentes',
          'GRAVAÇÃO e produção',
          'Composição',
          'Recepção crítica',
          'Lançamento e promoção',
          'Influências',
          'Capa',
        ),
      ),
    ).toEqual({
      contexto: ['Antecedentes'],
      gravacao: ['GRAVAÇÃO e produção', 'Composição'],
      recepcao: ['Recepção crítica', 'Lançamento e promoção'],
      legado: ['Influências'],
      mais: ['Capa'],
    })
  })

  it('títulos em inglês também', () => {
    expect(
      partes(
        artigo(
          'Background',
          'Writing',
          'Critical reception',
          'Legacy',
          'Title',
        ),
      ),
    ).toEqual({
      contexto: ['Background'],
      gravacao: ['Writing'],
      recepcao: ['Critical reception'],
      legado: ['Legacy'],
      mais: ['Title'],
    })
  })

  it('faixas, créditos, paradas, certificações e referências ficam fora', () => {
    expect(
      partes(
        artigo(
          'Lista de faixas',
          'Faixas',
          'Créditos',
          'Personnel',
          'Paradas e posições',
          'Certificações',
          'Certifications and sales',
          'Release history',
          'Notas e referências',
          'Ligações externas',
        ),
      ),
    ).toEqual({})
  })

  it('OK Computer: as subseções seguem a parte, e "Faixas 1–6" é análise', () => {
    const { partes } = estudoDoTexto(okComputer.query.pages[0].extract)
    expect(partes.map((p) => p.id)).toEqual([
      'contexto',
      'gravacao',
      'recepcao',
      'legado',
      'mais',
    ])
    const titulos = (id: string) =>
      partes.find((p) => p.id === id)!.secoes.map((s) => s.titulo)
    expect(titulos('legado')).toContain('Avaliação retrospectiva')
    expect(titulos('mais')).toContain('Faixas 1–6')
    expect(titulos('mais')).not.toContain('Disco 2 do OKNOTOK de 2017')
  })
})

describe('contextoDoEstudo (história 55)', () => {
  it('o primeiro parágrafo da parte Contexto', () => {
    const estudo = estudoDoTexto(artigo('Contexto', 'Gravação'))
    expect(contextoDoEstudo(estudo)).toBe('Texto de Contexto.')
    expect(comecoDaParte(estudo, 'gravacao')).toBe('Texto de Gravação.')
    expect(comecoDaParte(estudo, 'legado')).toBeUndefined()
  })

  it('sem a parte, o primeiro parágrafo do artigo', () => {
    expect(contextoDoEstudo(estudoDoTexto(artigo('Gravação')))).toBe(
      'Introdução.',
    )
  })
})
