/**
 * Espera `ms` milissegundos. Se o sinal for cancelado antes, rejeita com o
 * motivo do cancelamento (um `AbortError`), para quem saiu da tela não ficar
 * esperando à toa.
 */
export function dormir(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolver, rejeitar) => {
    if (signal?.aborted) {
      rejeitar(signal.reason)
      return
    }
    const cancelar = () => {
      clearTimeout(id)
      rejeitar(signal?.reason)
    }
    const id = setTimeout(() => {
      signal?.removeEventListener('abort', cancelar)
      resolver()
    }, ms)
    signal?.addEventListener('abort', cancelar, { once: true })
  })
}
