// O caminho percorrido no app, para o Voltar (DESIGN.md, Navigation): "volta
// pelo caminho percorrido; quem entra direto por um link volta à tela de
// cima". O Layout guarda as telas por onde o usuário passou e o título de
// cada uma; o Voltar lê a anterior.

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigationType } from 'react-router'

/** As entradas do histórico, pela `key` da location, e a posição atual. */
export interface Caminho {
  chaves: readonly string[]
  posicao: number
}

type TipoDeNavegacao = 'PUSH' | 'REPLACE' | 'POP'

/**
 * O caminho depois de uma navegação. PUSH corta o que estava à frente (como
 * o navegador); REPLACE troca a entrada atual (as abas do Artista); POP anda
 * até a entrada conhecida, ou recomeça se ela veio de antes do app abrir.
 */
export function avancar(
  caminho: Caminho,
  chave: string,
  tipo: TipoDeNavegacao,
): Caminho {
  if (tipo === 'PUSH') {
    const chaves = [...caminho.chaves.slice(0, caminho.posicao + 1), chave]
    return { chaves, posicao: chaves.length - 1 }
  }
  if (tipo === 'REPLACE') {
    const chaves = caminho.chaves.with(caminho.posicao, chave)
    return { chaves, posicao: caminho.posicao }
  }
  const posicao = caminho.chaves.indexOf(chave)
  return posicao >= 0
    ? { chaves: caminho.chaves, posicao }
    : { chaves: [chave], posicao: 0 }
}

export interface TelaAnterior {
  /** O título da tela, se ela o registrou (useTituloDaPagina). */
  titulo?: string
}

interface ContextoDoCaminho {
  /** A tela de onde o usuário veio; sem ela, ele entrou direto. */
  anterior?: TelaAnterior
  registrarTitulo: (chave: string, titulo: string) => void
  /** O artista por onde o usuário passou por último (decisão 0056). */
  ultimoArtista: { current: string | undefined }
}

export const ContextoCaminho = createContext<ContextoDoCaminho>({
  registrarTitulo: () => {},
  ultimoArtista: { current: undefined },
})

/** O caminho do app, para o Layout pôr no ContextoCaminho. */
export function useCaminhoPercorrido(): ContextoDoCaminho {
  const { key } = useLocation()
  const tipo = useNavigationType() as TipoDeNavegacao
  const [caminho, setCaminho] = useState<Caminho>({
    chaves: [key],
    posicao: 0,
  })
  const [chaveVista, setChaveVista] = useState(key)
  const [titulos, setTitulos] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  )

  // Atualizado durante a renderização, para o Voltar já nascer certo na
  // tela nova (em vez de mostrar por um instante o caminho antigo).
  if (key !== chaveVista) {
    setChaveVista(key)
    setCaminho(avancar(caminho, key, tipo))
  }

  const registrarTitulo = useCallback((chave: string, titulo: string) => {
    setTitulos((atuais) =>
      atuais.get(chave) === titulo
        ? atuais
        : new Map(atuais).set(chave, titulo),
    )
  }, [])

  const ultimoArtista = useRef<string>(undefined)

  const chaveAnterior =
    caminho.posicao > 0 ? caminho.chaves[caminho.posicao - 1] : undefined

  return useMemo(
    () => ({
      anterior:
        chaveAnterior === undefined
          ? undefined
          : { titulo: titulos.get(chaveAnterior) },
      registrarTitulo,
      ultimoArtista,
    }),
    [chaveAnterior, titulos, registrarTitulo],
  )
}

export function useCaminho(): ContextoDoCaminho {
  return useContext(ContextoCaminho)
}
