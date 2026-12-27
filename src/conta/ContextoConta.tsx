// A conta (Fase 8, docs/fase-8.md, F8-1): com alguém dentro, liga a
// sincronização; sem ninguém, o catálogo abre para leitura, e guardar pede a
// conta (decisão 0060, que substitui em parte a 0018). Sem servidor configurado (os testes e o Dev sem .env.local),
// o app funciona como antes, só com o navegador.

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAmbiente } from '../contextoAmbiente'
import { ContextoRegistro, useBanco, useRegistro } from '../dados/contextoBanco'
import { registroDeVisita } from '../dados/registroDeVisita'
import { limparDadosDoNavegador } from '../dados/sincronizacao'
import { cancelarOPush } from '../pwa/push'
import { DialogoDeEntrar } from '../telas/conta/Entrar'
import { guardarIntencao, type Intencao } from './intencao'
import { Sincronizador } from './sincronizador'
import type { ServicoDeConta, Usuario } from './tipos'
import { ContextoConta, type Conta } from './useConta'
import { ContextoVisitante, type Visitante } from './useVisitante'

type Sessao =
  { carregando: true } | { carregando: false; usuario: Usuario | null }

export function PortaoDaConta({
  servico,
  children,
}: {
  servico: ServicoDeConta | null | undefined
  children: ReactNode
}) {
  if (!servico) return children
  return <ComConta servico={servico}>{children}</ComConta>
}

interface PedidoDeConta {
  para?: string
  loginFalhou?: boolean
}

function ComConta({
  servico,
  children,
}: {
  servico: ServicoDeConta
  children: ReactNode
}) {
  const ambiente = useAmbiente()
  const banco = useBanco()
  const registro = useRegistro()
  const [sessao, setSessao] = useState<Sessao>({ carregando: true })
  const [pedido, setPedido] = useState<PedidoDeConta>()

  useEffect(() => {
    let ligado = true
    servico
      .usuarioAtual()
      .catch(() => null)
      .then((usuario) => {
        if (!ligado) return
        setSessao({ carregando: false, usuario })
        // O Google ou o link devolveu um erro: diz o que houve.
        if (!usuario && servico.erroDoRetorno())
          setPedido({ loginFalhou: true })
      })
    const desligar = servico.aoMudar((usuario) => {
      if (ligado) setSessao({ carregando: false, usuario })
    })
    return () => {
      ligado = false
      desligar()
    }
  }, [servico])

  const usuario = sessao.carregando ? null : sessao.usuario
  // A mesma pessoa chega de novo a cada sessão renovada: só a troca de id
  // monta outro sincronizador.
  const id = usuario?.id
  const sincronizador = useMemo(
    () => (id ? new Sincronizador(banco, servico.servidor, id) : null),
    [banco, servico, id],
  )
  useEffect(() => {
    if (!sincronizador) return
    sincronizador.iniciar()
    return () => sincronizador.parar()
  }, [sincronizador])

  const conta = useMemo<Conta | null>(
    () =>
      sincronizador && usuario
        ? {
            servico,
            usuario,
            sincronizador,
            async sair(mesmoSemSincronizar = false) {
              const sincronizou = await sincronizador.agora()
              if (!sincronizou && !mesmoSemSincronizar) return false
              await sincronizador.encerrar()
              // Com a sessão ainda valendo: o aparelho para de receber os
              // avisos desta conta (Fase 9).
              await cancelarOPush(servico.comunidade)
              await limparDadosDoNavegador(banco)
              await servico.sair()
              return true
            },
            async apagar() {
              // Se o pedido falhar, a sincronização continua ligada.
              await servico.apagarConta()
              await sincronizador.encerrar()
              // O servidor já apagou a inscrição; falta a do navegador.
              await cancelarOPush(null)
              await limparDadosDoNavegador(banco)
              // A conta já não existe: sair só limpa a sessão deste navegador.
              await servico.sair().catch(() => undefined)
            },
          }
        : null,
    [banco, servico, sincronizador, usuario],
  )

  const pedirConta = useCallback(
    (para?: string, intencao?: Intencao) => {
      guardarIntencao(ambiente, intencao)
      setPedido({ para })
    },
    [ambiente],
  )
  const visitante = useMemo<Visitante | null>(
    () => (conta ? null : { servico, pedirConta }),
    [conta, servico, pedirConta],
  )
  const registroDaVez = useMemo(
    () => (visitante ? registroDeVisita(registro, pedirConta) : registro),
    [visitante, registro, pedirConta],
  )
  // Quem entrou não encontra o pedido aberto se sair depois.
  if (conta && pedido) setPedido(undefined)

  if (sessao.carregando) return <p className="sr-only">Carregando…</p>
  // A mesma árvore com e sem conta: entrar não desmonta a tela aberta.
  return (
    <ContextoConta value={conta}>
      <ContextoVisitante value={visitante}>
        <ContextoRegistro value={registroDaVez}>
          {children}
          {visitante && pedido && (
            <DialogoDeEntrar
              servico={servico}
              {...pedido}
              aoFechar={() => {
                guardarIntencao(ambiente, undefined)
                setPedido(undefined)
              }}
            />
          )}
        </ContextoRegistro>
      </ContextoVisitante>
    </ContextoConta>
  )
}
