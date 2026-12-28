import { useAoEntrar } from '../conta/useAoEntrar'
import type { BancoDoUsuario } from '../dados/banco'
import { useBanco } from '../dados/contextoBanco'
import type { EscutaAberta } from './RegistrarEscuta'

/** Quem já ouviu o disco registra uma reescuta. */
export const modoDoRegistro = (
  banco: BancoDoUsuario,
  albumId: string,
): Promise<'registrar' | 'reescuta'> =>
  banco.escutas
    .where('albumId')
    .equals(albumId)
    .count()
    .catch(() => 0)
    .then((quantas) => (quantas > 0 ? 'reescuta' : 'registrar'))

/**
 * Na tela que abre o diálogo: depois do login, reabre-o no disco que pediu a
 * conta (decisão 0070). Quem já tinha ouvido, em outro aparelho, registra uma
 * reescuta.
 */
export function useEscutaAoEntrar(abrir: (escuta: EscutaAberta) => void) {
  const banco = useBanco()
  useAoEntrar('escuta', ({ retrato }) => {
    void modoDoRegistro(banco, retrato.albumId).then((modo) =>
      abrir({ modo, retrato }),
    )
  })
}
