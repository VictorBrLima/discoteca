import { memo, useRef } from 'react'
import { OBRA } from './exemplos'
import { CapaDoExemplo } from './partes'
import { aparecerEmFila, subida, useEntrada } from './rolagem'

/** O terceiro da fila é o da vez: dois já foram, e o seguinte é o próximo. */
const VEZ = 2
const SITUACAO = ['Ouvido', 'Ouvido', 'Agora', 'Próximo']

/** A obra do Radiohead em fila, com o disco da vez maior que os outros. */
export const Obra = memo(function Obra({
  semMovimento,
}: {
  semMovimento: boolean
}) {
  const fila = useRef<HTMLOListElement>(null)
  useEntrada(
    fila,
    (ol) =>
      aparecerEmFila(
        ol.children as HTMLCollectionOf<HTMLElement>,
        subida(ol, 0.05, 0.55) * 12,
        3,
      ),
    semMovimento,
  )
  return (
    <section id="obra" className="chao">
      <div className="conteudo">
        <h2 tabIndex={-1}>A obra inteira, na ordem em que saiu</h2>
        <p className="subtitulo">
          Escolha um artista. A Discoteca põe os discos originais em fila e
          mostra qual é o próximo.
        </p>
        <ol ref={fila} className="fila">
          {OBRA.map((disco, i) => (
            <li
              key={disco.id}
              className={i < VEZ ? 'ouvido' : i === VEZ ? 'da-vez' : 'falta'}
            >
              <CapaDoExemplo disco={disco} />
              <span className="ano">{disco.ano}</span>
              <b>{disco.titulo}</b>
              <small>{SITUACAO[i]}</small>
            </li>
          ))}
        </ol>
        <p className="nota-de-rodape">
          Exemplo: a obra do Radiohead, com dois discos já ouvidos.
        </p>
      </div>
    </section>
  )
})
