/**
 * O que o navegador sabe mandar: a imagem; só texto, como o Firefox do
 * Android; ou nada, como o navegador de dentro de outros apps, onde sobra o
 * link do WhatsApp (decisão 0094).
 */
export function oQueManda(): 'imagem' | 'link' | 'whatsapp' {
  // Com conteúdo, porque um arquivo vazio pode ser recusado.
  const teste = new File(['disco'], 'disco.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [teste] })) return 'imagem'
  return typeof navigator.share === 'function' ? 'link' : 'whatsapp'
}
