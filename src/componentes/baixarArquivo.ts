/** Baixa um texto como arquivo, pelo link temporário que os navegadores aceitam. */
export function baixarArquivo(
  nome: string,
  conteudo: string,
  tipo = 'application/json',
): void {
  const endereco = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const link = document.createElement('a')
  link.href = endereco
  link.download = nome
  link.click()
  // O navegador já tem o arquivo; o endereço pode ir embora.
  setTimeout(() => URL.revokeObjectURL(endereco), 0)
}
