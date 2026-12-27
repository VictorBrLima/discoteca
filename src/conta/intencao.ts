// O que a pessoa sem conta tocou, guardado até o login terminar (decisão 0070).
// Fica no localStorage pelo mesmo motivo do destino (destino.ts): o Google sai
// do app, e o link do e-mail abre em outra aba.

import type { Ambiente } from '../ambiente'
import type { Nota, RetratoDeAlbum, SituacaoGuardada } from '../dados/banco'
import type { FaixaParaGuardar } from '../dados/registro'
import type { Modo } from '../dominio/tipos'
import { rotaDoEndereco } from '../enderecos'

export type Intencao =
  | { tipo: 'escuta'; retrato: RetratoDeAlbum }
  | { tipo: 'nota'; albumId: string; nota: Nota | undefined }
  | {
      tipo: 'situacao'
      retrato: RetratoDeAlbum
      situacao: SituacaoGuardada | undefined
    }
  | { tipo: 'favorito'; retrato: RetratoDeAlbum }
  | { tipo: 'favorita'; faixa: FaixaParaGuardar }
  | { tipo: 'anotar'; gravacaoId: string }
  /** `de`: o álbum ou a gravação que vai para a lista. */
  | { tipo: 'listas'; de: string }
  | { tipo: 'link' }
  | { tipo: 'corrigir' }
  | { tipo: 'seguir' }
  | { tipo: 'conhecer' }
  | { tipo: 'jornada'; modo: Modo }
  | { tipo: 'conhecidos'; modo: Modo }
  | { tipo: 'trilha' }
  | { tipo: 'tirar-da-trilha'; albumId: string }

/** Passado este prazo, o login começou por outro motivo. */
const VALIDADE = 60 * 60 * 1000

const chave = (ambiente: Ambiente) => `discoteca-${ambiente.nome}-intencao`

/** Guarda a intenção com a tela em que nasceu; sem ela, esquece a anterior. */
export function guardarIntencao(
  ambiente: Ambiente,
  intencao: Intencao | undefined,
  agora = Date.now(),
): void {
  try {
    if (!intencao) return localStorage.removeItem(chave(ambiente))
    const { pathname } = location
    const tela = rotaDoEndereco(ambiente, { pathname, search: '' })
    localStorage.setItem(
      chave(ambiente),
      JSON.stringify({ intencao, tela, em: agora }),
    )
  } catch {
    // Sem armazenamento, a pessoa entra e toca de novo.
  }
}

/** A intenção guardada, se nasceu nesta tela. Vale uma vez só. */
export function recolherIntencao(
  ambiente: Ambiente,
  tela: string,
  agora = Date.now(),
): Intencao | null {
  try {
    const guardado = localStorage.getItem(chave(ambiente))
    if (!guardado) return null
    localStorage.removeItem(chave(ambiente))
    const lido = JSON.parse(guardado) as {
      intencao?: Intencao
      tela?: string
      em?: number
    }
    return lido.intencao &&
      lido.tela === tela &&
      typeof lido.em === 'number' &&
      agora - lido.em <= VALIDADE
      ? lido.intencao
      : null
  } catch {
    // Guardado ilegível: a pessoa toca de novo.
    return null
  }
}
