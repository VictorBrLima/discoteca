// O convite do Início para instalar a Discoteca (decisão 0099): depois da
// segunda escuta, só no celular ou no tablet, e nunca mais depois do "Agora não".

import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useAvisar } from '../componentes/avisos'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../componentes/estilos'
import { IconeBaixar } from '../componentes/icones'
import { PassosDoIphone } from '../componentes/PassosDoIphone'
import { useBanco } from '../dados/contextoBanco'
import { useJeitoDeInstalar } from '../pwa/instalar'
import { instalarApp } from '../pwa/registrar'

/** Antes disto, a pessoa ainda está conhecendo a Discoteca. */
const ESCUTAS_PARA_CONVIDAR = 2

export function ConviteParaInstalar({ escutas }: { escutas: number }) {
  const banco = useBanco()
  const avisar = useAvisar()
  const jeito = useJeitoDeInstalar()
  const [passos, setPassos] = useState(false)
  const dispensado = useLiveQuery(
    async () =>
      (await banco.configuracoes.get('conviteParaInstalar'))?.valor ===
      'dispensado',
    [banco],
  )
  const noAparelho =
    jeito === 'iphone' ||
    (jeito === 'botao' && /Android/.test(navigator.userAgent))
  if (!noAparelho || dispensado !== false || escutas < ESCUTAS_PARA_CONVIDAR)
    return null

  async function dispensar() {
    try {
      await banco.configuracoes.put({
        chave: 'conviteParaInstalar',
        valor: 'dispensado',
      })
      // A faixa some: o foco vai ao título da tela.
      document
        .querySelector<HTMLElement>('main h1')
        ?.focus({ preventScroll: true })
      avisar({
        texto: 'Se mudar de ideia, dá para instalar em Configurações.',
      })
    } catch {
      avisar({ texto: 'Não deu para guardar a escolha. Tente de novo.' })
    }
  }

  /** Recusar o pedido do navegador também é um "Agora não". */
  async function instalar() {
    if (!(await instalarApp().catch(() => true))) await dispensar()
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
        <button
          type="button"
          onClick={() => void dispensar()}
          className={BOTAO_FANTASMA}
        >
          {passos ? 'Fechar' : 'Agora não'}
        </button>
      </div>
    </aside>
  )
}
