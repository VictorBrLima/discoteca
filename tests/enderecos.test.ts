import { afterEach, describe, expect, it } from 'vitest'
import { ambienteDoModo } from '../src/ambiente'
import { trocarEnderecoAntigo } from '../src/enderecoAntigo'
import {
  ehDoAmbiente,
  enderecoDaRota,
  rotaAntiga,
  rotaDoEndereco,
} from '../src/enderecos'

const QA = ambienteDoModo('qa')
const PRD = ambienteDoModo('production')

describe('endereços sem # (decisão 0061)', () => {
  afterEach(() => history.replaceState(null, '', '/'))

  it('a rota ganha e perde a base do ambiente', () => {
    expect(enderecoDaRota(PRD, '/album/x')).toBe('/discoteca/album/x')
    expect(enderecoDaRota(QA, '/')).toBe('/discoteca/qa/')
    expect(
      rotaDoEndereco(QA, {
        pathname: '/discoteca/qa/album/x',
        search: '?aba=critica',
      }),
    ).toBe('/album/x?aba=critica')
  })

  it('só "#/…" é um endereço antigo', () => {
    expect(rotaAntiga('#/album/x')).toBe('/album/x')
    expect(rotaAntiga('#conteudo')).toBeNull()
    expect(rotaAntiga('')).toBeNull()
  })

  it('o QA, dentro do endereço do PRD, não é do PRD', () => {
    expect(ehDoAmbiente(PRD, '/discoteca/album/x')).toBe(true)
    expect(ehDoAmbiente(PRD, '/discoteca/qa')).toBe(false)
    expect(ehDoAmbiente(PRD, '/discoteca/qa/album/x')).toBe(false)
    expect(ehDoAmbiente(QA, '/discoteca/qa/album/x')).toBe(true)
    expect(ehDoAmbiente(QA, '/discoteca/')).toBe(false)
  })

  it('um link antigo vira o de agora, com a busca', () => {
    history.replaceState(null, '', '/discoteca/#/album/x?edicao=e1&faixa=f1')
    trocarEnderecoAntigo(PRD)
    expect(location.href).toBe(
      `${location.origin}/discoteca/album/x?edicao=e1&faixa=f1`,
    )
  })
})
