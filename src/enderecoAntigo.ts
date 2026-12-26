// Os links de antes da decisão 0061 traziam a rota depois do #. O 404.html
// também os usa, para o GitHub Pages abrir uma rota que não tem arquivo.

import type { Ambiente } from './ambiente'
import { enderecoDaRota, rotaAntiga } from './enderecos'

/** Antes de o roteador ler o endereço: "#/album/x" vira "/album/x". */
export function trocarEnderecoAntigo(ambiente: Ambiente): void {
  const rota = rotaAntiga(location.hash)
  if (rota !== null)
    history.replaceState(history.state, '', enderecoDaRota(ambiente, rota))
}

/** Um link antigo aberto com o app já na tela só muda o #: nada recarrega. */
export function acompanharEnderecoAntigo(
  navegar: (rota: string) => unknown,
): void {
  addEventListener('hashchange', () => {
    const rota = rotaAntiga(location.hash)
    if (rota !== null) navegar(rota)
  })
}
