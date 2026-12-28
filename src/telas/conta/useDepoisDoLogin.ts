// Depois do login: concluir o que a pessoa tocou sem conta (decisão 0070) ou,
// no primeiro, as boas-vindas (Fase 8, docs/fase-8.md, F8-3).

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { recolherIntencao, valeEmTodaTela } from '../../conta/intencao'
import type { IntencaoPendente } from '../../conta/useAoEntrar'
import { useConta, useSincronizacao } from '../../conta/useConta'
import { useAmbiente } from '../../contextoAmbiente'
import { useBanco } from '../../dados/contextoBanco'

/**
 * Quanto a tela tem para concluir: os discos podem demorar a chegar. Depois,
 * um item que só apareça ao mexer num filtro não a conclui de surpresa.
 */
const PRAZO_MS = 60_000

/** O link do e-mail abre outra aba: só a que a pessoa vê conclui. */
const ouvirAba = (avisar: () => void) => {
  document.addEventListener('visibilitychange', avisar)
  return () => document.removeEventListener('visibilitychange', avisar)
}
const abaAVista = () => document.visibilityState !== 'hidden'

/**
 * Espera a primeira rodada de sincronização da sessão: o que desceu da conta
 * pode já trazer as boas-vindas vistas, ou o ♥ que a pessoa acabou de tocar.
 * Devolve a intenção para a tela concluir; com ela, as boas-vindas ficam para
 * a próxima visita. Sem ela, leva às boas-vindas quem ainda não as viu.
 */
export function useDepoisDoLogin(): IntencaoPendente | null {
  const ambiente = useAmbiente()
  const conta = useConta()
  const { primeira } = useSincronizacao()
  const banco = useBanco()
  const vistas = useLiveQuery(
    async () => (await banco.configuracoes.get('boasVindas'))?.valor === true,
    [banco],
  )
  const navegar = useNavigate()
  const { pathname, search } = useLocation()
  const levou = useRef(false)
  const aVista = useSyncExternalStore(ouvirAba, abaAVista)
  const [pendente, setPendente] = useState<
    IntencaoPendente & { tela: string }
  >()

  useEffect(() => {
    if (!conta || !primeira || !aVista) return
    const intencao = recolherIntencao(ambiente, pathname)
    if (intencao) {
      levou.current = true
      // Fora do efeito, para não renderizar em cascata.
      queueMicrotask(() =>
        setPendente({ intencao, feita: false, tela: pathname }),
      )
      return
    }
    if (vistas !== false || levou.current) return
    levou.current = true
    if (pathname !== '/boas-vindas')
      void navegar('/boas-vindas', { state: { de: pathname + search } })
  }, [ambiente, conta, primeira, aVista, vistas, pathname, search, navegar])

  // Quem saiu da tela, ou da conta, desistiu.
  const vale =
    pendente !== undefined &&
    conta !== null &&
    (pendente.tela === pathname || valeEmTodaTela(pendente.intencao))
  if (pendente && !vale) setPendente(undefined)
  useEffect(() => {
    if (!pendente) return
    const prazo = setTimeout(() => setPendente(undefined), PRAZO_MS)
    return () => clearTimeout(prazo)
  }, [pendente])
  return vale ? pendente : null
}
