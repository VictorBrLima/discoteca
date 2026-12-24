// Os testes rodam sem service worker: o registro não faz nada.
export function registerSW() {
  return async () => undefined
}
