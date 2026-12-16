import { describe, expect, it } from 'vitest'
import {
  acrescentarRemotos,
  casar,
  prepararConsulta,
  resultadosLocais,
  type Candidato,
  type Consulta,
} from '../../src/dominio/busca'
import { normalizar } from '../../src/dominio/texto'

/** Um item como o do índice: o nome e o nome normalizado. */
function item(nome: string) {
  return { nome, nomeSemAcentos: normalizar(nome) }
}

/** A qualidade do casamento do texto digitado com o nome; null se não casa. */
function qualidade(texto: string, nome: string): number | null {
  const consulta = prepararConsulta(texto)
  if (!consulta) throw new Error(`"${texto}" não é uma consulta`)
  return casar(consulta, item(nome))
}

const acha = (texto: string, nome: string) =>
  expect(
    qualidade(texto, nome),
    `"${texto}" deveria achar "${nome}"`,
  ).not.toBeNull()
const naoAcha = (texto: string, nome: string) =>
  expect(
    qualidade(texto, nome),
    `"${texto}" não deveria achar "${nome}"`,
  ).toBeNull()

describe('comparação tolerante (fase-1.md, Busca)', () => {
  it('caso de aceite: "Beyonse" e "Beyonce" acham "Beyoncé"', () => {
    acha('Beyonse', 'Beyoncé')
    acha('Beyonce', 'Beyoncé')
  })

  it('ignora maiúsculas, acentos e pontuação', () => {
    acha('BEYONCÉ', 'Beyoncé')
    acha('sao paulo', 'São Paulo')
    acha('rem', 'R.E.M.')
    acha('ac/dc', 'AC/DC')
  })

  it('casa pelo início das palavras, não pelo meio', () => {
    acha('comp', 'OK Computer')
    acha('r', 'Radiohead')
    naoAcha('puter', 'OK Computer')
    naoAcha('head', 'Radiohead')
  })

  it('com vários termos, cada um casa com o início de uma palavra', () => {
    acha('ok comp', 'OK Computer')
    acha('dark moon', 'The Dark Side of the Moon')
    naoAcha('ok xyz', 'OK Computer')
  })

  it('nome escrito sem a separação: "acdc" acha "AC/DC"', () => {
    acha('acdc', 'AC/DC')
    acha('acd', 'AC/DC')
  })

  it('até 3 letras, nenhum erro', () => {
    acha('rad', 'Radiohead')
    naoAcha('rsd', 'Radiohead')
  })

  it('de 4 a 7 letras, 1 erro', () => {
    acha('rsdi', 'Radiohead')
    acha('rsdioh', 'Radiohead')
    naoAcha('rsdiph', 'Radiohead')
  })

  it('a partir de 8 letras, 2 erros', () => {
    acha('rsdiohes', 'Radiohead')
    naoAcha('rsdiphes', 'Radiohead')
  })

  it('letra trocada, faltando, sobrando ou invertida conta 1 erro', () => {
    acha('beyonse', 'Beyoncé') // trocada
    acha('beyone', 'Beyoncé') // faltando
    acha('beyyonce', 'Beyoncé') // sobrando
    acha('beyocne', 'Beyoncé') // invertida
  })

  it('casa com o início da palavra mesmo com erro: "beyomc" acha "Beyoncé"', () => {
    acha('beyomc', 'Beyoncé')
  })

  it('texto vazio ou só de espaços não é consulta', () => {
    expect(prepararConsulta('')).toBeNull()
    expect(prepararConsulta('   ')).toBeNull()
  })
})

describe('qualidade do casamento (menor é melhor)', () => {
  it('nome igual vem antes de nome que começa pelo texto', () => {
    expect(qualidade('the the', 'The The')!).toBeLessThan(
      qualidade('the the', 'The Theatre')!,
    )
  })

  it('nome que começa pelo texto vem antes do texto no início de outra palavra', () => {
    expect(qualidade('never', 'Nevermind')!).toBeLessThan(
      qualidade('never', 'Smells Never')!,
    )
  })

  it('sem erro vem antes de com erro, e 1 erro antes de 2', () => {
    const exato = qualidade('radiohead', 'Radiohead')!
    const umErro = qualidade('radiohed', 'Radiohead')!
    const doisErros = qualidade('rsdiohed', 'Radiohead')!
    const palavra = qualidade('radio', 'Video Radio')!
    expect(palavra).toBeLessThan(umErro)
    expect(exato).toBeLessThan(umErro)
    expect(umErro).toBeLessThan(doisErros)
  })
})

// Nomes feitos só de símbolos normalizam para texto vazio: no índice de
// 16 dez, os álbuns "÷", "×", "✝", "?", "=" e "<|°_°|>" (comentário da #8).
describe('nomes que normalizam para texto vazio', () => {
  it('"÷" acha o álbum "÷", e "×" acha "×", pelo texto original', () => {
    acha('÷', '÷')
    acha('×', '×')
    acha(' ÷ ', '÷')
  })

  it('cada símbolo acha só o seu', () => {
    naoAcha('÷', '×')
    naoAcha('×', '÷')
  })

  it('"x" não acha "×"', () => {
    naoAcha('x', '×')
  })

  it('um símbolo não acha todos os itens', () => {
    naoAcha('÷', 'Radiohead')
    naoAcha('?', 'OK Computer')
  })

  it('"<|°_°|>" acha pelo próprio texto, inteiro ou pelo começo', () => {
    acha('<|°_°|>', '<|°_°|>')
    acha('<|°', '<|°_°|>')
    naoAcha('°_°', '<|°_°|>')
  })

  it('um texto com letras não acha um nome só de símbolos', () => {
    naoAcha('divide', '÷')
  })
})

function doIndice(mbid: string, nome: string, posicao: number): Candidato {
  return { mbid, ...item(nome), posicao }
}

/** Fonte de itens do usuário de teste: jornadas, escutas, ♥ e abertos antes. */
function doUsuario(mbid: string, nome: string): Candidato {
  return { mbid, ...item(nome), doUsuario: true }
}

function consulta(texto: string): Consulta {
  return prepararConsulta(texto)!
}

const mbids = (lista: Array<{ mbid: string }>) => lista.map((r) => r.mbid)

describe('resultadosLocais (ordem: usuário, qualidade, posição)', () => {
  it('itens do usuário vêm primeiro, mesmo com casamento pior', () => {
    const resultado = resultadosLocais(
      consulta('radio'),
      [doUsuario('video-radio', 'Video Radio')],
      [doIndice('radiohead', 'Radiohead', 1)],
    )
    expect(mbids(resultado)).toEqual(['video-radio', 'radiohead'])
  })

  it('depois, a qualidade do casamento, mesmo contra a posição no índice', () => {
    const resultado = resultadosLocais(
      consulta('never'),
      [],
      [
        doIndice('smells', 'Smells Never', 1),
        doIndice('nevermind', 'Nevermind', 50),
      ],
    )
    expect(mbids(resultado)).toEqual(['nevermind', 'smells'])
  })

  it('com a mesma qualidade, a melhor posição no índice vem antes', () => {
    const resultado = resultadosLocais(
      consulta('r'),
      [],
      [
        doIndice('rihanna', 'Rihanna', 30),
        doIndice('radiohead', 'Radiohead', 1),
        doIndice('rammstein', 'Rammstein', 12),
      ],
    )
    expect(mbids(resultado)).toEqual(['radiohead', 'rammstein', 'rihanna'])
  })

  it('entre itens do usuário, também vale a qualidade do casamento', () => {
    const resultado = resultadosLocais(
      consulta('mo'),
      [doUsuario('modest', 'Modest Mouse'), doUsuario('mo', 'MØ')],
      [],
    )
    expect(mbids(resultado)).toEqual(['mo', 'modest'])
  })

  it('um item que está no índice e na história do usuário aparece uma vez, como do usuário', () => {
    const resultado = resultadosLocais(
      consulta('radio'),
      [doUsuario('radiohead', 'Radiohead')],
      [
        doIndice('radiohead', 'Radiohead', 1),
        doIndice('radio', 'Radio Ga Ga', 9),
      ],
    )
    expect(mbids(resultado)).toEqual(['radiohead', 'radio'])
    expect(resultado[0].doUsuario).toBe(true)
  })

  it('o que não casa fica de fora', () => {
    const resultado = resultadosLocais(
      consulta('beyonse'),
      [doUsuario('radiohead', 'Radiohead')],
      [doIndice('beyonce', 'Beyoncé', 99), doIndice('bjork', 'Björk', 80)],
    )
    expect(mbids(resultado)).toEqual(['beyonce'])
  })

  it('para no limite, depois de ordenar', () => {
    const resultado = resultadosLocais(
      consulta('r'),
      [],
      [
        doIndice('rihanna', 'Rihanna', 30),
        doIndice('radiohead', 'Radiohead', 1),
        doIndice('rammstein', 'Rammstein', 12),
      ],
      2,
    )
    expect(mbids(resultado)).toEqual(['radiohead', 'rammstein'])
  })
})

describe('acrescentarRemotos (história 6)', () => {
  const locais = [
    doIndice('radiohead', 'Radiohead', 1),
    doIndice('rammstein', 'Rammstein', 12),
  ]
  const remoto = (mbid: string) => ({
    ...doIndice(mbid, mbid, 0),
    posicao: undefined,
  })

  it('os que já estavam na tela ficam nos mesmos lugares, e os remotos entram abaixo na ordem do MusicBrainz', () => {
    const resultado = acrescentarRemotos(locais, [remoto('b'), remoto('a')])
    expect(resultado[0]).toBe(locais[0])
    expect(resultado[1]).toBe(locais[1])
    expect(mbids(resultado)).toEqual(['radiohead', 'rammstein', 'b', 'a'])
  })

  it('descarta o remoto com um MBID já mostrado', () => {
    const resultado = acrescentarRemotos(locais, [
      remoto('radiohead'),
      remoto('a'),
    ])
    expect(mbids(resultado)).toEqual(['radiohead', 'rammstein', 'a'])
  })

  it('um MBID repetido na resposta do MusicBrainz aparece uma vez', () => {
    const resultado = acrescentarRemotos([], [remoto('a'), remoto('a')])
    expect(mbids(resultado)).toEqual(['a'])
  })

  it('até 25 remotos', () => {
    const remotos = Array.from({ length: 30 }, (_, i) => remoto(`r${i}`))
    const resultado = acrescentarRemotos(locais, remotos)
    expect(resultado).toHaveLength(2 + 25)
    expect(resultado.at(-1)!.mbid).toBe('r24')
  })
})
