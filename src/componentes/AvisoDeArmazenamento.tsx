// O navegador recusou guardar os dados (decisão 0019): um aviso, uma vez só,
// com link para o backup. Ele espera a pessoa sair da tela em que registrou:
// ali, a vez é do próximo disco (decisão 0051). O alerta completo fica em
// Configurações.

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import { useHref, useLocation, useNavigate } from 'react-router'
import { useConta } from '../conta/useConta'
import { useBanco } from '../dados/contextoBanco'
import { useAvisar } from './avisos'

/** Mais do que um aviso comum: há um link para seguir e aparece uma vez só. */
const DURACAO = 15000

export function AvisoDeArmazenamento() {
  const banco = useBanco()
  const avisar = useAvisar()
  // Com conta, o servidor guarda tudo: não há o que perder.
  const temConta = useConta() !== null
  const { pathname } = useLocation()
  const backup = useHref('/configuracoes/backup')
  const navegar = useNavigate()
  const antes = useRef<boolean>(undefined)
  const telaDoRegistro = useRef<string>(undefined)
  const recusada = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('persistencia'))?.valor === 'recusada',
    [banco],
  )

  useEffect(() => {
    // Recusada com o app aberto: foi o registro feito nesta tela.
    if (antes.current === false && recusada) telaDoRegistro.current = pathname
    antes.current = recusada
    if (temConta || !recusada || telaDoRegistro.current === pathname) return
    const { configuracoes } = banco
    // Numa transação, para duas abas (ou dois efeitos) não avisarem juntas.
    banco
      .transaction('rw', configuracoes, async () => {
        if (await configuracoes.get('avisoDeArmazenamento')) return false
        await configuracoes.put({ chave: 'avisoDeArmazenamento', valor: true })
        return true
      })
      .then((primeira) => {
        if (primeira)
          avisar({
            texto:
              'Este navegador pode apagar seus registros se faltar espaço.',
            link: {
              texto: 'Fazer backup',
              href: backup,
              aoAbrir: () => void navegar('/configuracoes/backup'),
            },
            duracao: DURACAO,
          })
      })
      // Sem conseguir marcar, não insiste: o alerta continua em Configurações.
      .catch(() => {})
  }, [recusada, temConta, pathname, banco, avisar, backup, navegar])

  return null
}
