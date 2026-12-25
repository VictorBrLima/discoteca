// Depois do primeiro login, as boas-vindas (Fase 8, docs/fase-8.md, F8-3).

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useConta, useSincronizacao } from '../../conta/useConta'
import { useBanco } from '../../dados/contextoBanco'

/**
 * Leva às boas-vindas depois da primeira rodada de sincronização da sessão,
 * se a conta ainda não as viu: o que desceu da conta pode já trazer a marca.
 */
export function useBoasVindasDepoisDoCadastro() {
  const conta = useConta()
  const { primeira } = useSincronizacao()
  const banco = useBanco()
  const vistas = useLiveQuery(
    async () => (await banco.configuracoes.get('boasVindas'))?.valor === true,
    [banco],
  )
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const levou = useRef(false)

  useEffect(() => {
    if (!conta || !primeira || vistas !== false || levou.current) return
    levou.current = true
    if (pathname !== '/boas-vindas')
      void navegar('/boas-vindas', { state: { de: pathname } })
  }, [conta, primeira, vistas, pathname, navegar])
}
