import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { BOTAO_PRIMARIO } from '../componentes/estilos'
import { useTituloDaPagina } from '../tituloDaPagina'

/** Quando a página foi recarregada sozinha pela última vez. */
const RECARREGOU = 'discoteca-recarregou'
/** Uma falha logo depois de recarregar não é de versão: mostra o aviso. */
const INTERVALO = 10 * 60_000

/** Cada navegador diz do seu jeito que o arquivo da tela não chegou. */
const faltouOArquivo = (erro: unknown): boolean =>
  erro instanceof Error &&
  /dynamically imported module|importing a module script|preload CSS/i.test(
    erro.message,
  )

/**
 * Uma versão nova publicada com o app aberto troca o nome dos arquivos das
 * telas (decisão 0071). Recarregar resolve; sem poder guardar que já tentou,
 * não tenta, para não recarregar sem fim.
 */
function recarregarUmaVez(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RECARREGOU)) < INTERVALO)
      return false
    sessionStorage.setItem(RECARREGOU, String(Date.now()))
  } catch {
    return false
  }
  location.reload()
  return true
}

/** No lugar da tela que falhou ao abrir. */
export function NaoAbriu() {
  useTituloDaPagina('Não foi possível abrir')
  const erro = useRouteError()
  useEffect(() => {
    if (faltouOArquivo(erro)) recarregarUmaVez()
  }, [erro])

  return (
    <section role="alert" className="conteudo py-12">
      <h1 tabIndex={-1} className="tipo-display outline-none">
        Esta tela não abriu
      </h1>
      <p className="mt-5 max-w-[60ch] text-tinta-suave">
        A Discoteca não conseguiu abrir esta tela agora.
      </p>
      <button
        type="button"
        onClick={() => location.reload()}
        className={`mt-8 ${BOTAO_PRIMARIO}`}
      >
        Tentar de novo
      </button>
    </section>
  )
}

/** Enquanto o arquivo da tela chega: a faixa só aparece se demorar. */
export function Chegando() {
  return (
    <div role="progressbar" aria-label="Abrindo a tela" className="chegando" />
  )
}
