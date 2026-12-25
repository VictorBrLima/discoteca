/** Baixa um texto como arquivo, pelo link temporário que os navegadores aceitam. */
export function baixarArquivo(
  nome: string,
  conteudo: string,
  tipo = 'application/json',
): void {
  baixarBlob(nome, new Blob([conteudo], { type: tipo }))
}

/** O mesmo, para o que já é um arquivo (a imagem para compartilhar). */
export function baixarBlob(nome: string, blob: Blob): void {
  const endereco = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = endereco
  link.download = nome
  link.click()
  // O navegador já tem o arquivo; o endereço pode ir embora.
  setTimeout(() => URL.revokeObjectURL(endereco), 0)
}
