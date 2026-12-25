import { CAMINHO_DA_ESTRELA } from './icones'
import { MarcaDaSituacao } from './MenuDeSituacao'
import type { RegistroDoDisco } from '../dados/consultasDoRegistro'
import { NOMES_DAS_SITUACOES, textoDaNota } from '../dominio/registro'

/** A situação de um disco numa lista; no Ouvido com nota, a estrela e a nota. */
export function SituacaoComNota({
  situacao,
  nota,
}: Pick<RegistroDoDisco, 'situacao' | 'nota'>) {
  if (!situacao) return 'Ainda não ouvido'
  if (situacao !== 'ouvido' || nota === undefined)
    return (
      <>
        <MarcaDaSituacao situacao={situacao} />
        {NOMES_DAS_SITUACOES[situacao]}
      </>
    )
  return (
    <>
      <MarcaDaSituacao situacao="ouvido" />
      <span className="sr-only">Ouvido, nota </span>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className="ml-1 size-3.5 fill-estrela stroke-estrela-contorno"
        strokeWidth="1.4"
      >
        <path d={CAMINHO_DA_ESTRELA} />
      </svg>
      {textoDaNota(nota)}
    </>
  )
}
