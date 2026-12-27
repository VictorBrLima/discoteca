import type { RetratoDeAlbum, SituacaoGuardada } from '../dados/banco'
import { useAoEntrar } from '../conta/useAoEntrar'
import { useExigirConta } from '../conta/useVisitante'
import { useBanco, useRegistro } from '../dados/contextoBanco'
import { useAvisar } from './avisos'

/**
 * Guardar a situação e alternar o ♥ de um álbum, com os avisos: a tabela da
 * Discografia e a página do Álbum fazem o mesmo (decisão 0019).
 */
export function useAcoesDoDisco() {
  const banco = useBanco()
  const registro = useRegistro()
  const avisar = useAvisar()
  const exigirConta = useExigirConta()

  const acoes = {
    async guardarSituacao(
      retrato: RetratoDeAlbum,
      situacao: SituacaoGuardada | undefined,
    ) {
      if (
        exigirConta('guardar a situação do disco', {
          tipo: 'situacao',
          retrato,
          situacao,
        })
      )
        return
      try {
        await registro.definirSituacao(retrato, situacao)
      } catch {
        avisar({ texto: 'Não deu para guardar a situação. Tente de novo.' })
      }
    },

    async favoritar(retrato: RetratoDeAlbum) {
      if (exigirConta('guardar seus favoritos', { tipo: 'favorito', retrato }))
        return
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

  useAoEntrar('situacao', ({ retrato, situacao }) => {
    void acoes.guardarSituacao(retrato, situacao)
  })
  useAoEntrar('favorito', ({ retrato }) => {
    // Alternar tiraria o ♥ de quem já o tinha na conta.
    void banco.biblioteca
      .get(retrato.albumId)
      .catch(() => undefined)
      .then((item) =>
        item?.favorito
          ? avisar({ texto: `${retrato.titulo} já está nos seus favoritos.` })
          : acoes.favoritar(retrato),
      )
  })

  return acoes
}
