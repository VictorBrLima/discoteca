import { useAmbiente } from '../contextoAmbiente'

/** A faixa do QA, no alto de toda tela (decisão 0011). */
export function FaixaQA() {
  const { faixaQA } = useAmbiente()
  if (!faixaQA) return null
  return (
    <div className="border-b border-cobalto bg-faixa-qa">
      <p className="conteudo flex items-center gap-3 py-2.5 tipo-pequeno">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          className="size-5 flex-none fill-none stroke-destaque"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 3h6M10 3v6l-5 9.5A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3M7.5 15h9" />
        </svg>
        QA: ambiente de testes. Os dados daqui não se misturam com os reais.
      </p>
    </div>
  )
}
