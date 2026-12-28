// Como este aparelho instala a Discoteca (decisão 0099), para o convite do
// Início e para as Configurações.

import type { Ambiente } from '../ambiente'
import { useApp } from './registrar'

/** O Safari e os navegadores do iPhone e do iPad que têm Compartilhar. */
export function ehIphone({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean {
  // O iPad se apresenta como um Mac, só que com toque.
  const daApple =
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  // Dentro de outro app (Instagram, por exemplo) não dá para instalar.
  return daApple && /Safari\//.test(userAgent)
}

/**
 * No Android, o Firefox e outros que não são do Chromium não têm o pedido de
 * instalação: ali a Discoteca oferece o .apk (decisão 0101).
 */
export const precisaDoApk = (
  { userAgent }: Pick<Navigator, 'userAgent'>,
  temPedido = 'onbeforeinstallprompt' in window,
): boolean => /Android/.test(userAgent) && !temPedido

/** O .apk de cada ambiente, em public/app, feito por android/. */
export const enderecoDoApk = ({ base, faixaQA }: Ambiente): string =>
  `${base}app/discoteca${faixaQA ? '-qa' : ''}.apk`

export type JeitoDeInstalar = 'botao' | 'iphone' | 'apk' | 'menu'

/** null com o app já instalado neste aparelho. */
export function useJeitoDeInstalar(): JeitoDeInstalar | null {
  const { instalacao, instalado } = useApp()
  if (instalado) return null
  if (instalacao) return 'botao'
  if (ehIphone(navigator)) return 'iphone'
  return precisaDoApk(navigator) ? 'apk' : 'menu'
}
