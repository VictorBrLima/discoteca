import type { RetratoDeAlbum, SituacaoGuardada } from '../dados/banco'
import { useRegistro } from '../dados/contextoBanco'
import { useAvisar } from './avisos'

/**
 * Guardar a situação e alternar o ♥ de um álbum, com os avisos: a tabela da
 * Discografia e a página do Álbum fazem o mesmo (decisão 0019).
 */
export function useAcoesDoDisco() {
  const registro = useRegistro()
  const avisar = useAvisar()

  return {
    async guardarSituacao(
      retrato: RetratoDeAlbum,
      situacao: SituacaoGuardada | undefined,
    ) {
      try {
        await registro.definirSituacao(retrato, situacao)
      } catch {
        avisar({ texto: 'Não deu para guardar a situação. Tente de novo.' })
      }
    },

    async favoritar(retrato: RetratoDeAlbum) {
      try {
        const { favorito, desfazer } = await registro.alternarFavorito(retrato)
        avisar({
          texto: favorito
            ? `${retrato.titulo} está nos seus favoritos.`
            : `${retrato.titulo} saiu dos seus favoritos.`,
          desfazer,
          muda: [`favorito:${retrato.albumId}`],
        })
      } catch {
        avisar({ texto: 'Não deu para guardar o ♥. Tente de novo.' })
      }
    },
  }
}
