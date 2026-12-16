import { describe, expect, it } from 'vitest'
import { casar, prepararConsulta } from '../../src/dominio/busca'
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
