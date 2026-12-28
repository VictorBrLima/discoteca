// Configurações › App e avisos (Fase 7, docs/fase-7.md): instalar a Discoteca
// e ligar a notificação dos lançamentos dos artistas seguidos. Com conta e a
// chave VAPID no build, ela vem pelo push do servidor (Fase 9).

import { useState } from 'react'
import { AO_ABRIR_O_APK, BaixarOApk } from '../componentes/BaixarOApk'
import { BOTAO_SECUNDARIO } from '../componentes/estilos'
import { IconeBaixar } from '../componentes/icones'
import { PassosDoIphone } from '../componentes/PassosDoIphone'
import { guardarNotificacao, useNotificacaoLigada } from '../dados/avisos'
import { useBanco } from '../dados/contextoBanco'
import {
  desligarConferenciaPeriodica,
  ligarConferenciaPeriodica,
} from '../pwa/conferenciaPeriodica'
import { cancelarOPush, inscreverNoPush } from '../pwa/push'
import { useJeitoDeInstalar } from '../pwa/instalar'
import { instalarApp } from '../pwa/registrar'
import { useServicoDaComunidade } from './comunidade/useComunidade'
import { SecaoDasConfiguracoes } from './SecaoDasConfiguracoes'

export function AppEAvisos() {
  const banco = useBanco()
  const ligada = useNotificacaoLigada()
  const comunidade = useServicoDaComunidade()
  const jeito = useJeitoDeInstalar()
  const [mensagem, setMensagem] = useState('')

  async function mudar(ligar: boolean) {
    setMensagem('')
    try {
      if (!ligar) {
        await guardarNotificacao(banco, false)
        await desligarConferenciaPeriodica()
        await cancelarOPush(comunidade)
        await banco.configuracoes.put({ chave: 'pushAtivo', valor: false })
        return
      }
      if (!('Notification' in window)) {
        setMensagem('Este navegador não mostra notificações.')
        return
      }
      const permissao = await Notification.requestPermission()
      if (permissao !== 'granted') {
        setMensagem(
          'O navegador bloqueou as notificações da Discoteca. Libere nas permissões do site para ligar.',
        )
        return
      }
      await guardarNotificacao(banco, true)
      const push = comunidade ? await inscreverNoPush(comunidade) : false
      await banco.configuracoes.put({ chave: 'pushAtivo', valor: push })
      if (push) {
        setMensagem(
          'Ligada. A Discoteca avisa dos lançamentos, mesmo com o app fechado.',
        )
        return
      }
      setMensagem(
        (await ligarConferenciaPeriodica())
          ? 'Ligada. A Discoteca confere os lançamentos de tempos em tempos, mesmo fechada.'
          : 'Ligada. A Discoteca confere os lançamentos quando você abre o app.',
      )
    } catch {
      setMensagem('Não deu para guardar a escolha. Tente de novo.')
    }
  }

  return (
    <SecaoDasConfiguracoes id="app-titulo" titulo="App e avisos">
      <p>
        Instalada, a Discoteca abre pela tela inicial, em tela cheia, e funciona
        sem internet com o que você já abriu.
      </p>
      {jeito === null ? (
        <p className="mt-2 text-tinta-suave">
          A Discoteca já está instalada neste aparelho.
        </p>
      ) : jeito === 'botao' ? (
        <button
          type="button"
          onClick={() => void instalarApp()}
          className={`mt-4 ${BOTAO_SECUNDARIO}`}
        >
          <IconeBaixar />
          Instalar a Discoteca
        </button>
      ) : jeito === 'iphone' ? (
        <PassosDoIphone className="mt-3" />
      ) : jeito === 'apk' ? (
        <div className="mt-4">
          <BaixarOApk />
          <p className="mt-2 text-tinta-suave">{AO_ABRIR_O_APK}</p>
        </div>
      ) : (
        <p className="mt-2 text-tinta-suave">
          Para instalar, use o menu do navegador: no Chrome, "Instalar app"; no
          iPhone, "Compartilhar" e depois "Adicionar à Tela de Início".
        </p>
      )}

      <label className="mt-6 flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={ligada ?? false}
          disabled={ligada === undefined}
          aria-describedby="avisos-texto"
          onChange={(e) => void mudar(e.target.checked)}
          className="mt-0.5 size-5 flex-none accent-destaque"
        />
        <span className="font-semibold">
          Avisar dos lançamentos com notificação
        </span>
      </label>
      <p id="avisos-texto" className="text-tinta-suave">
        Quando um artista que você segue lançar um disco. Sem a notificação, os
        discos novos aparecem no Início e nas Novidades.
      </p>
      <p role="status" className="mt-3 min-h-6 text-tinta-suave">
        {mensagem}
      </p>
    </SecaoDasConfiguracoes>
  )
}
