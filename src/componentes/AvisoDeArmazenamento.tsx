// O navegador recusou guardar os dados (decisão 0019): um aviso, uma vez só,
// logo depois do primeiro registro, com link para o backup. O alerta completo
// fica em Configurações.

import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { useBanco } from '../dados/contextoBanco'
import { useAvisar } from './avisos'

/** Mais do que um aviso comum: há um link para seguir e aparece uma vez só. */
const DURACAO = 15000

export function AvisoDeArmazenamento() {
  const banco = useBanco()
  const avisar = useAvisar()
  const recusada = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('persistencia'))?.valor === 'recusada',
    [banco],
  )

  useEffect(() => {
    if (!recusada) return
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
            link: { texto: 'Fazer backup', href: '#/configuracoes' },
            duracao: DURACAO,
          })
      })
      // Sem conseguir marcar, não insiste: o alerta continua em Configurações.
      .catch(() => {})
  }, [recusada, banco, avisar])

  return null
}
