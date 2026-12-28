// O que a pessoa sem conta tocou, guardado até o login terminar (decisão 0070).
// Fica no localStorage pelo mesmo motivo do destino (destino.ts): o Google sai
// do app, e o link do e-mail abre em outra aba.

import type { Ambiente } from '../ambiente'
import type {
  Jornada,
  Nota,
  RetratoDeAlbum,
  SituacaoGuardada,
} from '../dados/banco'
import type { FaixaParaGuardar } from '../dados/registro'
import type { Modo } from '../dominio/tipos'
import { rotaDoEndereco } from '../enderecos'
import type { JornadaRecebida } from './jornadas'

/** O que uma jornada precisa para começar, sem nada para ler depois. */
export type JornadaAComecar = Pick<
  Jornada,
  'artistaId' | 'nome' | 'modo' | 'discos'
>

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
  /** As duas da abertura do app instalado (decisão 0105). */
  | { tipo: 'jornadas'; jornadas: JornadaAComecar[] }
  | { tipo: 'escolher-artistas' }
  /** A do link, inteira: o login não a pede de novo (decisão 0107). */
  | { tipo: 'jornada-recebida'; recebida: JornadaRecebida }

/** Passado este prazo, o login começou por outro motivo. */
const VALIDADE = 60 * 60 * 1000
/** As jornadas escolhidas na abertura esperam a conta chegar, mesmo tarde. */
const VALIDADE_DAS_JORNADAS = 24 * 60 * 60 * 1000

/** Quem a conclui é o Layout, e não uma tela: vale em qualquer uma. */
export const valeEmTodaTela = ({ tipo }: Intencao) => tipo === 'jornadas'

function ler(ambiente: Ambiente, agora: number) {
  const lido = JSON.parse(localStorage.getItem(chave(ambiente)) ?? 'null') as {
    intencao?: Intencao
    tela?: string
    em?: number
  } | null
  if (!lido?.intencao || typeof lido.em !== 'number') return null
  const { intencao, tela, em } = lido
  const validade =
    intencao.tipo === 'jornadas' ? VALIDADE_DAS_JORNADAS : VALIDADE
  return agora - em <= validade ? { intencao, tela } : null
}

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

/** O tipo da intenção guardada, sem a recolher. */
export function intencaoGuardada(
  ambiente: Ambiente,
  agora = Date.now(),
): Intencao['tipo'] | null {
  try {
    return ler(ambiente, agora)?.intencao.tipo ?? null
  } catch {
    return null
  }
}

/** A intenção guardada, se nasceu nesta tela. Vale uma vez só. */
export function recolherIntencao(
  ambiente: Ambiente,
  tela: string,
  agora = Date.now(),
): Intencao | null {
  try {
    const lida = ler(ambiente, agora)
    localStorage.removeItem(chave(ambiente))
    return lida && (lida.tela === tela || valeEmTodaTela(lida.intencao))
      ? lida.intencao
      : null
  } catch {
    // Guardado ilegível: a pessoa toca de novo.
    return null
  }
}
