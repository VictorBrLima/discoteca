import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useCaminho } from './componentes/caminho'
import { useAmbiente } from './contextoAmbiente'

/**
 * Título da aba do navegador para a tela atual: "Tela · Discoteca", ou só
 * "Discoteca" no Início. No QA, ganha "QA · " na frente, para a aba de testes
 * nunca se confundir com a do app de verdade. O mesmo nome vai para o caminho
 * percorrido: é o que o Voltar da tela seguinte mostra.
 */
export function useTituloDaPagina(tela?: string) {
  const { faixaQA } = useAmbiente()
  const { key, pathname } = useLocation()
  const { registrarTitulo } = useCaminho()

  useEffect(() => {
    const base = tela ? `${tela} · Discoteca` : 'Discoteca'
    document.title = faixaQA ? `QA · ${base}` : base
  }, [tela, faixaQA])

  useEffect(() => {
    const nome = tela ?? (pathname === '/' ? 'Início' : undefined)
    if (nome) registrarTitulo(key, nome)
  }, [tela, pathname, key, registrarTitulo])
}
