// Compartilhar uma jornada (decisão 0107): a de quem criou abre a janela; a que
// veio de outra pessoa só copia o link dela.

import { useState } from 'react'
import { useAvisar } from '../../componentes/avisos'
import { BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { IconeCompartilhar } from '../../componentes/icones'
import { useConta } from '../../conta/useConta'
import { useAmbiente } from '../../contextoAmbiente'
import type { JornadaPropria } from '../../dados/banco'
import { rotaDoLink } from '../../dominio/jornadasProprias'
import { enderecoDaRota } from '../../enderecos'
import { CompartilharJornada } from './CompartilharJornada'

/** Sem conta (os testes e o Dev sem servidor), não aparece. */
export function BotaoCompartilharJornada({
  jornada,
}: {
  jornada: JornadaPropria
}) {
  const conta = useConta()
  const [aberta, setAberta] = useState(false)
  if (!conta) return null
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setAberta(true)}
        className={BOTAO_SECUNDARIO}
      >
        <IconeCompartilhar className="size-[18px]" />
        Compartilhar
      </button>
      {aberta && (
        <CompartilharJornada
          jornada={jornada}
          conta={conta}
          aoFechar={() => setAberta(false)}
        />
      )}
    </>
  )
}

export function CopiarLinkDaJornada({
  nome,
  codigo,
}: {
  nome: string
  codigo: string
}) {
  const ambiente = useAmbiente()
  const avisar = useAvisar()
  async function copiar() {
    try {
      await navigator.clipboard.writeText(
        location.origin + enderecoDaRota(ambiente, rotaDoLink(nome, codigo)),
      )
      avisar({ texto: 'Link da jornada copiado.' })
    } catch {
      avisar({ texto: 'Não deu para copiar o link. Tente de novo.' })
    }
  }
  return (
    <button
      type="button"
      onClick={() => void copiar()}
      className={BOTAO_SECUNDARIO}
    >
      <IconeCompartilhar className="size-[18px]" />
      Compartilhar
    </button>
  )
}
