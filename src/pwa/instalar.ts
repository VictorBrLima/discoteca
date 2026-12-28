// Como este aparelho instala a Discoteca (decisão 0099), para o convite do
// Início e para as Configurações.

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

export type JeitoDeInstalar = 'botao' | 'iphone' | 'menu'

/** null com o app já instalado neste aparelho. */
export function useJeitoDeInstalar(): JeitoDeInstalar | null {
  const { instalacao, instalado } = useApp()
  if (instalado) return null
  if (instalacao) return 'botao'
  return ehIphone(navigator) ? 'iphone' : 'menu'
}
