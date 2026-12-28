/** O lado maior da foto guardada: o dobro do LP, que é onde ela mais cresce. */
const LADO = 800
/** O servidor aceita 500 KB; em base64, são um terço a mais de letras. */
const MAXIMO_DE_LETRAS = 660_000

/**
 * A foto diminuída e em JPEG, no formato `data:`. Desenhar de novo também tira
 * o que a câmera guarda junto, como o lugar. Lança se o arquivo não é uma foto
 * que o navegador abra.
 */
export async function prepararFoto(arquivo: Blob): Promise<string> {
  const imagem = await createImageBitmap(arquivo)
  try {
    const escala = Math.min(1, LADO / Math.max(imagem.width, imagem.height))
    const tela = document.createElement('canvas')
    tela.width = Math.max(1, Math.round(imagem.width * escala))
    tela.height = Math.max(1, Math.round(imagem.height * escala))
    const pincel = tela.getContext('2d')!
    // O JPEG não tem transparência: sem isto, o fundo do PNG fica preto.
    pincel.fillStyle = '#fff'
    pincel.fillRect(0, 0, tela.width, tela.height)
    pincel.drawImage(imagem, 0, 0, tela.width, tela.height)
    for (const qualidade of [0.85, 0.7, 0.5]) {
      const foto = tela.toDataURL('image/jpeg', qualidade)
      if (foto.length <= MAXIMO_DE_LETRAS) return foto
    }
    throw new Error('A foto ficou grande demais.')
  } finally {
    imagem.close()
  }
}
