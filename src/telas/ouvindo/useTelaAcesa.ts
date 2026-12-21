import { useEffect, useState } from 'react'

/**
 * Mantém a tela acesa enquanto o componente está montado (história 67). O
 * navegador solta a trava quando a aba some, então ela é pedida de novo na
 * volta. Sem suporte, ou se o aparelho recusar (bateria fraca), nada muda.
 * Devolve se a tela está acesa por aqui.
 */
export function useTelaAcesa(): boolean {
  const [acesa, setAcesa] = useState(false)
  useEffect(() => {
    // Os tipos dizem que sempre existe; nem todo navegador tem.
    const trava = navigator.wakeLock as WakeLock | undefined
    if (!trava) return
    let montado = true
    let atual: WakeLockSentinel | undefined
    // Duas travas pedidas juntas deixariam uma sem quem a solte.
    let pedindo = false

    async function pedir() {
      if (document.visibilityState !== 'visible' || !trava) return
      if (pedindo || (atual && !atual.released)) return
      pedindo = true
      try {
        const nova = await trava.request('screen')
        // Saiu da tela enquanto o navegador respondia.
        if (!montado) return void nova.release()
        atual = nova
        nova.addEventListener('release', () => {
          if (montado) setAcesa(false)
        })
        setAcesa(true)
      } catch {
        // Recusada: a tela apaga como sempre.
      } finally {
        pedindo = false
      }
    }
    const aoVoltar = () => void pedir()
    void pedir()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      montado = false
      document.removeEventListener('visibilitychange', aoVoltar)
      void atual?.release()
    }
  }, [])
  return acesa
}
