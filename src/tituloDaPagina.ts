import { useEffect } from 'react'
import { useAmbiente } from './contextoAmbiente'

/**
 * Título da aba do navegador para a tela atual: "Tela · Discoteca", ou só
 * "Discoteca" no Início. No QA, ganha "QA · " na frente, para a aba de testes
 * nunca se confundir com a do app de verdade.
 */
export function useTituloDaPagina(tela?: string) {
  const { faixaQA } = useAmbiente()

  useEffect(() => {
    const base = tela ? `${tela} · Discoteca` : 'Discoteca'
    document.title = faixaQA ? `QA · ${base}` : base
  }, [tela, faixaQA])
}
