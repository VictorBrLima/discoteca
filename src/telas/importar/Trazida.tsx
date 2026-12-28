import { useState } from 'react'
import { Link } from 'react-router'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { pararVinda, type EstadoDaVindaDasNotas } from '../../dados/trazerNotas'
import { contar } from '../../dominio/numeros'

function resumo(ouvidos: number, queroOuvir: number): string {
  const foram = (n: number) =>
    `${contar(n, 'disco', 'discos')} ${n === 1 ? 'entrou' : 'entraram'}`
  const ouvido = ouvidos === 1 ? 'ouvido' : 'ouvidos'
  if (queroOuvir === 0) return `${foram(ouvidos)} como ${ouvido}.`
  if (ouvidos === 0) return `${foram(queroOuvir)} no Quero ouvir.`
  return `${foram(ouvidos)} como ${ouvido} e ${queroOuvir.toLocaleString('pt-BR')} no Quero ouvir.`
}

/** Depois de gravar: o que entrou, com o Desfazer à mão até a pessoa sair. */
export function Trazida({
  ouvidos,
  queroOuvir,
  desfazer,
}: Extract<EstadoDaVindaDasNotas, { fase: 'trazida' }>) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState(false)

  async function voltarAtras() {
    setOcupado(true)
    setErro(false)
    try {
      await desfazer()
    } catch {
      setErro(true)
      setOcupado(false)
    }
  }

  return (
    <div className="mt-8 max-w-[60ch]">
      <h2 data-foco tabIndex={-1} className="tipo-headline outline-none">
        {resumo(ouvidos, queroOuvir)}
      </h2>
      {ouvidos > 0 && (
        <p className="mt-3 text-tinta-suave">
          Eles ficam sem data: contam na Biblioteca e nas jornadas, e não
          aparecem no Diário. Ninguém mais os vê.
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          to={`/biblioteca?situacao=${ouvidos > 0 ? 'ouvido' : 'quero-ouvir'}`}
          className={BOTAO_SECUNDARIO}
        >
          Ver na Biblioteca
        </Link>
        <button
          type="button"
          onClick={pararVinda}
          disabled={ocupado}
          className={BOTAO_SECUNDARIO}
        >
          Trazer outro arquivo
        </button>
        <button
          type="button"
          onClick={() => void voltarAtras()}
          disabled={ocupado}
          className={BOTAO_FANTASMA}
        >
          Desfazer
        </button>
      </div>
      {erro && (
        <p role="alert" className="mt-3 font-semibold text-erro">
          Não deu para desfazer. Tente de novo.
        </p>
      )}
    </div>
  )
}
