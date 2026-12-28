import { useAvisar } from '../../componentes/avisos'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeRanking, IconeVisto } from '../../componentes/icones'
import type { Lista } from '../../dados/banco'
import { useRegistro } from '../../dados/contextoBanco'

/** Liga e desliga o ranking da lista (decisão 0092). */
export function BotaoRanking({ lista }: { lista: Lista }) {
  const registro = useRegistro()
  const avisar = useAvisar()
  const ligado = lista.ranking === true
  const Icone = ligado ? IconeVisto : IconeRanking

  async function trocar() {
    try {
      await registro.ligarRanking(lista.id, !ligado)
    } catch {
      avisar({ texto: 'Não deu para mudar a lista. Tente de novo.' })
    }
  }

  return (
    <button
      type="button"
      aria-pressed={ligado}
      title={
        ligado
          ? 'Voltar a ser uma lista comum'
          : 'Mostrar como ranking, do primeiro ao último lugar'
      }
      onClick={() => void trocar()}
      className={`${BOTAO_SECUNDARIO} aria-pressed:border-tinta aria-pressed:bg-superficie-elevada`}
    >
      <Icone className="size-[18px]" />
      Ranking
    </button>
  )
}
