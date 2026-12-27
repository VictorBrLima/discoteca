import { useAoEntrar } from '../conta/useAoEntrar'
import { useBanco } from '../dados/contextoBanco'
import type { EscutaAberta } from './RegistrarEscuta'

/**
 * Na tela que abre o diálogo: depois do login, reabre-o no disco que pediu a
 * conta (decisão 0070). Quem já tinha ouvido, em outro aparelho, registra uma
 * reescuta.
 */
export function useEscutaAoEntrar(abrir: (escuta: EscutaAberta) => void) {
  const banco = useBanco()
  useAoEntrar('escuta', ({ retrato }) => {
    void banco.escutas
      .where('albumId')
      .equals(retrato.albumId)
      .count()
      .catch(() => 0)
      .then((quantas) =>
        abrir({ modo: quantas > 0 ? 'reescuta' : 'registrar', retrato }),
      )
  })
}
