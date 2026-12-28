// A conexão com o Spotify para as telas (Fase 10, decisão 0039). Sem Client
// ID no build (testes, Dev sem .env.local), o Spotify não aparece.

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAvisar } from '../componentes/avisos'
import { useConta } from '../conta/useConta'
import { useAmbiente } from '../contextoAmbiente'
import { rotaDoEndereco } from '../enderecos'
import { criarApiDoSpotify, type ApiDoSpotify } from './api'
import { ContextoDoSpotify, type Spotify } from './useSpotify'
import {
  apagarTokens,
  concluirConexao,
  enderecoDeConexao,
  lerTokens,
  tokenDeAcesso,
  type ConfiguracaoDoSpotify,
} from './sessao'

const AVISOS_DA_VOLTA = {
  conectado: 'Spotify conectado.',
  recusado: 'A conexão com o Spotify foi cancelada.',
  erro: 'Não deu para conectar ao Spotify. Tente de novo.',
} as const

export function ProvedorDoSpotify({
  config,
  api: apiDoTeste,
  children,
}: {
  config: ConfiguracaoDoSpotify | null | undefined
  /** Os testes passam uma API falsa. */
  api?: ApiDoSpotify
  children: ReactNode
}) {
  // Uma conexão por conta da Discoteca: sair desmonta esta e, com ela, o
  // estado, a API e o que estava rodando.
  const usuario = useConta()?.usuario.id ?? 'sem-conta'
  if (!config) return children
  return (
    <ComSpotify
      key={usuario}
      usuario={usuario}
      config={config}
      apiDoTeste={apiDoTeste}
    >
      {children}
    </ComSpotify>
  )
}

function ComSpotify({
  usuario,
  config,
  apiDoTeste,
  children,
}: {
  usuario: string
  config: ConfiguracaoDoSpotify
  apiDoTeste?: ApiDoSpotify
  children: ReactNode
}) {
  const avisar = useAvisar()
  const ambiente = useAmbiente()
  const [conectado, setConectado] = useState(() => {
    // Tokens de outra conta da Discoteca não valem aqui: são esquecidos.
    const tokens = lerTokens(config)
    if (tokens && tokens.usuario !== usuario) apagarTokens(config)
    return tokens?.usuario === usuario
  })
  const [sessao, setSessao] = useState(() => crypto.randomUUID())
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  // A volta da tela do Spotify, recolhida em main.tsx.
  useEffect(() => {
    let ligado = true
    void concluirConexao(config, undefined, undefined, usuario).then(
      (resultado) => {
        if (!ligado || !resultado) return
        if (resultado === 'conectado') setConectado(true)
        avisar({ texto: AVISOS_DA_VOLTA[resultado] })
      },
    )
    return () => {
      ligado = false
    }
  }, [config, avisar, usuario])

  const desconectar = useCallback(() => {
    apagarTokens(config)
    setConectado(false)
    setSessao(crypto.randomUUID())
  }, [config])

  // A conexão desta montagem: a API e a rodada só valem para ela.
  const conexao = useMemo(
    () => (conectado ? lerTokens(config)?.conexao : undefined),
    [conectado, config],
  )
  const api = useMemo(
    () =>
      apiDoTeste ??
      criarApiDoSpotify((forcar) =>
        tokenDeAcesso(config, { forcar, conexao }).catch((erro: unknown) => {
          // Sem tokens válidos, a tela volta a oferecer a conexão.
          if (lerTokens(config) === null) setConectado(false)
          throw erro
        }),
      ),
    [apiDoTeste, config, conexao],
  )

  const valor = useMemo<Spotify>(() => {
    return {
      disponivel: true,
      conectado,
      api: conectado ? api : null,
      async conectar() {
        location.assign(
          await enderecoDeConexao(
            config,
            rotaDoEndereco(ambiente, location),
            usuario,
          ),
        )
      },
      desconectar,
      sessao,
      ativo: () => {
        const tokens = lerTokens(config)
        return (
          vivo.current &&
          tokens !== null &&
          tokens.conexao === conexao &&
          tokens.usuario === usuario
        )
      },
    }
  }, [ambiente, api, conectado, conexao, config, desconectar, sessao, usuario])

  return <ContextoDoSpotify value={valor}>{children}</ContextoDoSpotify>
}
