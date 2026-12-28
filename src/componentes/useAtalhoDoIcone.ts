import { useEffect, useEffectEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ID_DO_CAMPO_DA_BUSCA } from './busca/Busca'
import { useRegistroDeEscuta } from './registroDeEscuta'

/**
 * Os atalhos de quem segura o ícone do app (decisão 0099), que abrem com
 * `?atalho=registrar` ou `?atalho=buscar`; os endereços estão no manifesto
 * (vite.config.ts). O endereço perde o atalho, para recarregar não o repetir.
 */
export function useAtalhoDoIcone(): void {
  const { pathname, search } = useLocation()
  const navegar = useNavigate()
  const registro = useRegistroDeEscuta()
  const atalho = new URLSearchParams(search).get('atalho')

  const abrir = useEffectEvent(() => {
    void navegar(pathname, { replace: true })
    if (atalho === 'registrar') registro?.escolherDisco()
    if (atalho === 'buscar')
      document.getElementById(ID_DO_CAMPO_DA_BUSCA)?.focus()
  })
  useEffect(() => {
    if (atalho) abrir()
  }, [atalho])
}
