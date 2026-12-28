// A abertura do app instalado (decisão 0105): quando ela aparece e o que
// sobrevive à ida e volta do login.

import type { Ambiente } from '../../ambiente'
import { CELULAR } from '../../componentes/useCelular'
import type { ResultadoDeArtista } from '../../componentes/busca/resultados'

export type ArtistaEscolhido = Pick<
  ResultadoDeArtista,
  'mbid' | 'nome' | 'foto'
>

/** Onde a pessoa estava: o Google sai do app e recarrega a página na volta. */
export interface Rascunho {
  tela: number
  artistas: ArtistaEscolhido[]
}

const chaveVista = (ambiente: Ambiente) =>
  `discoteca-${ambiente.nome}-abertura-vista`
const chaveRascunho = (ambiente: Ambiente) =>
  `discoteca-${ambiente.nome}-abertura`
const chaveComoApp = (ambiente: Ambiente) =>
  `discoteca-${ambiente.nome}-como-app`

/** Sem armazenamento (aba anônima, cota), segue como se não houvesse nada. */
function tentar<T>(acao: () => T, senao: T): T {
  try {
    return acao()
  } catch {
    return senao
  }
}

/**
 * Se o app foi aberto pelo ícone, no celular: a janela sem a barra do
 * navegador. No QA, `?comoapp` faz a aba valer como o app, desde o começo,
 * para rever a abertura sem instalar de novo.
 */
export function comoApp(ambiente: Ambiente): boolean {
  if (!window.matchMedia?.(CELULAR).matches) return false
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  if (!ambiente.faixaQA) return false
  return tentar(() => {
    if (new URLSearchParams(location.search).has('comoapp'))
      sessionStorage.setItem(chaveComoApp(ambiente), 'sim')
    return sessionStorage.getItem(chaveComoApp(ambiente)) !== null
  }, false)
}

/**
 * Na primeira visita deste aparelho, no Início e sem um atalho do ícone. A
 * rota é a do app, sem a base do ambiente.
 */
export function cabeAbertura(
  ambiente: Ambiente,
  { pathname, search }: { pathname: string; search: string },
): boolean {
  const busca = new URLSearchParams(search)
  if (pathname !== '/' || busca.has('atalho') || !comoApp(ambiente))
    return false
  if (ambiente.faixaQA && busca.has('comoapp')) return true
  return tentar(() => !localStorage.getItem(chaveVista(ambiente)), false)
}

/** Vista ou pulada: não volta neste aparelho. */
export function marcarAberturaVista(ambiente: Ambiente): void {
  tentar(() => {
    localStorage.setItem(chaveVista(ambiente), 'sim')
    sessionStorage.removeItem(chaveRascunho(ambiente))
  }, undefined)
}

export function guardarRascunho(ambiente: Ambiente, rascunho: Rascunho): void {
  tentar(
    () =>
      sessionStorage.setItem(chaveRascunho(ambiente), JSON.stringify(rascunho)),
    undefined,
  )
}

export function lerRascunho(ambiente: Ambiente): Rascunho | null {
  return tentar(() => {
    const lido = JSON.parse(
      sessionStorage.getItem(chaveRascunho(ambiente)) ?? 'null',
    ) as Partial<Rascunho> | null
    return typeof lido?.tela === 'number' && Array.isArray(lido.artistas)
      ? { tela: lido.tela, artistas: lido.artistas }
      : null
  }, null)
}
