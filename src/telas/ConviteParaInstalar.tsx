// O convite para instalar a Discoteca, só no celular ou no tablet: nas
// boas-vindas do primeiro login (decisão 0100) e, para quem não passou por
// elas neste aparelho, no Início depois da segunda escuta (decisão 0099). Quem
// segue sem instalar não o vê mais; o caminho continua em Configurações.

import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { useAvisar } from '../componentes/avisos'
import { AO_ABRIR_O_APK, BaixarOApk } from '../componentes/BaixarOApk'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../componentes/estilos'
import { IconeBaixar } from '../componentes/icones'
import { PassosDoIphone } from '../componentes/PassosDoIphone'
import type { BancoDoUsuario } from '../dados/banco'
import { useBanco } from '../dados/contextoBanco'
import { useJeitoDeInstalar } from '../pwa/instalar'
import { instalarApp } from '../pwa/registrar'

/** Antes disto, a pessoa ainda está conhecendo a Discoteca. */
const ESCUTAS_PARA_CONVIDAR = 2

type JeitoDoConvite = 'botao' | 'iphone' | 'apk'

/** Como convidar neste aparelho; null no computador ou já instalada. */
export function useConviteCabe(): JeitoDoConvite | null {
  const jeito = useJeitoDeInstalar()
  if (jeito === 'iphone' || jeito === 'apk') return jeito
  return jeito === 'botao' && /Android/.test(navigator.userAgent) ? jeito : null
}

export const dispensarConvite = (banco: BancoDoUsuario) =>
  banco.configuracoes.put({ chave: 'conviteParaInstalar', valor: 'dispensado' })

export function ConviteParaInstalar({ escutas }: { escutas: number }) {
  const banco = useBanco()
  const avisar = useAvisar()
  const jeito = useConviteCabe()
  const dispensado = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('conviteParaInstalar'))?.valor ===
      'dispensado',
    [banco],
  )
  if (!jeito || dispensado !== false || escutas < ESCUTAS_PARA_CONVIDAR)
    return null

  async function dispensar() {
    try {
      await dispensarConvite(banco)
      focarOTitulo()
      avisar({
        texto: 'Se mudar de ideia, dá para instalar em Configurações.',
      })
    } catch {
      avisar({ texto: 'Não deu para guardar a escolha. Tente de novo.' })
    }
  }

  return (
    <CartaoDeInstalar jeito={jeito} aoRecusar={dispensar}>
      {(passos) => (
        <button
          type="button"
          onClick={() => void dispensar()}
          className={BOTAO_FANTASMA}
        >
          {passos ? 'Fechar' : 'Agora não'}
        </button>
      )}
    </CartaoDeInstalar>
  )
}

function focarOTitulo() {
  document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
}

/** O convite em si: o botão do Android, o .apk ou os passos do iPhone. */
export function CartaoDeInstalar({
  jeito,
  nota,
  aoRecusar,
  children,
}: {
  jeito: JeitoDoConvite
  /** Uma linha a mais, embaixo dos botões. */
  nota?: ReactNode
  /** Recusar o pedido do navegador também é um "Agora não". */
  aoRecusar: () => Promise<void>
  /** Os outros botões; recebe se os passos do iPhone estão abertos. */
  children?: (passos: boolean) => ReactNode
}) {
  const [passos, setPassos] = useState(false)

  async function instalar() {
    // O cartão some nos dois casos: o foco vai ao título da tela.
    const recusou = !(await instalarApp().catch(() => true))
    focarOTitulo()
    if (recusou) await aoRecusar()
  }

  return (
    <aside
      aria-label="Instalar a Discoteca"
      className="rounded-md border border-linha bg-superficie px-4 py-3.5"
    >
      <p className="font-semibold">Deixe a Discoteca na tela inicial</p>
      <p className="mt-1 text-tinta-suave">
        Ela abre em tela cheia e funciona sem internet com o que você já abriu.
      </p>
      {passos && <PassosDoIphone className="mt-3" />}
      {jeito === 'apk' && (
        <p className="mt-1 text-tinta-suave">{AO_ABRIR_O_APK}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {jeito === 'botao' ? (
          <button
            type="button"
            onClick={() => void instalar()}
            className={BOTAO_SECUNDARIO}
          >
            <IconeBaixar />
            Instalar
          </button>
        ) : jeito === 'apk' ? (
          <BaixarOApk />
        ) : (
          !passos && (
            <button
              type="button"
              onClick={() => setPassos(true)}
              className={BOTAO_SECUNDARIO}
            >
              Ver como instalar
            </button>
          )
        )}
        {children?.(passos)}
      </div>
      {nota && <p className="mt-3 tipo-pequeno text-tinta-suave">{nota}</p>}
    </aside>
  )
}
