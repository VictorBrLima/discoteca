import { useEffect, useState } from 'react'
import { enderecoDireto, type LadoDaCapa } from '../api/capas'
import { useFontesDaBusca } from './busca/fontes'
import { enderecoDaCapa } from './busca/resultados'

/** Quanto a capa espera o servidor antes de ir ao Cover Art Archive. */
const ESPERA_MS = 1200

type Endereco = (lado: LadoDaCapa) => string

/**
 * De onde vem a capa: do endereço direto, se o servidor o conhece; senão, do
 * Cover Art Archive, que também vale quando o direto falha (decisão 0077).
 * `enderecos` é undefined enquanto o servidor não responde e null quando o
 * disco não tem capa.
 */
export function useCapa(album: string): {
  enderecos: Endereco | null | undefined
  aoFalhar: () => void
} {
  const { capas } = useFontesDaBusca()
  // O estado diz de que disco é: outro disco no mesmo lugar começa do zero.
  const [estado, setEstado] = useState<{
    album: string
    /** undefined é "o servidor não sabe": vale o Cover Art Archive. */
    caminho: string | null | undefined
  }>()
  const [falhou, setFalhou] = useState<string>()

  const naMemoria = capas?.conhecida(album)
  const respondeu = estado?.album === album
  const caminho = respondeu ? estado.caminho : naMemoria?.caminho
  const perguntar =
    capas?.ligadas === true && naMemoria === undefined && !respondeu

  useEffect(() => {
    if (!perguntar || !capas) return
    let saiu = false
    const responder = (resposta: string | null | undefined) => {
      clearTimeout(relogio)
      if (saiu) return
      saiu = true
      setEstado({ album, caminho: resposta })
    }
    const relogio = setTimeout(() => responder(undefined), ESPERA_MS)
    capas.buscar(album).then(responder, () => responder(undefined))
    return () => {
      saiu = true
      clearTimeout(relogio)
    }
  }, [perguntar, capas, album])

  const direto = `${album} direto`
  const arquivo = `${album} arquivo`
  if (falhou === arquivo || (caminho === null && falhou !== direto))
    return { enderecos: null, aoFalhar: () => {} }
  if (perguntar) return { enderecos: undefined, aoFalhar: () => {} }
  if (caminho && falhou !== direto)
    return {
      enderecos: (lado) => enderecoDireto(caminho, lado),
      aoFalhar: () => setFalhou(direto),
    }
  return {
    enderecos: (lado) => enderecoDaCapa(album, lado),
    aoFalhar: () => setFalhou(arquivo),
  }
}
