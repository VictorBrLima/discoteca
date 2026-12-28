/**
 * O aparelho se diz sem internet. Às vezes ele erra, com a conexão
 * funcionando: serve para não insistir, nunca para deixar de tentar.
 */
export const semInternet = (): boolean =>
  typeof navigator !== 'undefined' && navigator.onLine === false
