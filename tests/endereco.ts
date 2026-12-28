// O endereço nos testes de tela: o roteador lê a URL ao nascer e, depois,
// ouve o popstate, como no Voltar do navegador.

/** Digita o endereço; com o app já na tela, ele troca de tela. */
export function irPara(rota: string): void {
  history.pushState(null, '', rota)
  dispatchEvent(new PopStateEvent('popstate', { state: null }))
}

/** O caminho e a busca de agora: "/album/x?aba=critica". */
export const rotaAtual = (): string => location.pathname + location.search
