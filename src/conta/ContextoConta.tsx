// A conta obrigatória (Fase 8, docs/fase-8.md, F8-1; decisão 0018): sem
// ninguém dentro, o app mostra só a tela de entrar; com alguém, liga a
// sincronização. Sem servidor configurado (os testes e o Dev sem .env.local),
// o app funciona como antes, só com o navegador.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useBanco } from '../dados/contextoBanco'
import { limparDadosDoNavegador } from '../dados/sincronizacao'
import { cancelarOPush } from '../pwa/push'
import { Entrar } from '../telas/conta/Entrar'
import { Sincronizador } from './sincronizador'
import type { ServicoDeConta, Usuario } from './tipos'
import { ContextoConta, type Conta } from './useConta'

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

function ComConta({
  servico,
  children,
}: {
  servico: ServicoDeConta
  children: ReactNode
}) {
  const banco = useBanco()
  const [sessao, setSessao] = useState<Sessao>({ carregando: true })

  useEffect(() => {
    let ligado = true
    servico
      .usuarioAtual()
      .catch(() => null)
      .then((usuario) => {
        if (ligado) setSessao({ carregando: false, usuario })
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

  if (sessao.carregando) return <p className="sr-only">Carregando…</p>
  if (!conta) return <Entrar servico={servico} />
  return <ContextoConta value={conta}>{children}</ContextoConta>
}
