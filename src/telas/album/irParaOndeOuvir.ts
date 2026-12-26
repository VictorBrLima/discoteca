export const ID_DE_ONDE_OUVIR = 'onde-ouvir'

/** Do cabeçalho à lista dos outros streamings, com o foco no título dela. */
export function irParaOndeOuvir() {
  const titulo = document.getElementById(ID_DE_ONDE_OUVIR)
  titulo?.scrollIntoView({
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth',
  })
  titulo?.focus({ preventScroll: true })
}
