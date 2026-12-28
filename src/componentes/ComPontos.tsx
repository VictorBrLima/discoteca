/**
 * Um texto com partes separadas por " · " ou " • " que quebra a linha entre elas sem
 * deixar o ponto sobrando no fim nem no começo. Cada parte leva o seu ponto à
 * esquerda, e a margem negativa esconde o da que começa a linha.
 */
export function ComPontos({ texto }: { texto: string }) {
  const ponto = texto.includes(' • ') ? ' • ' : ' · '
  return (
    <span className="block overflow-x-clip">
      <span className="-ml-[0.8em] flex flex-wrap">
        {texto.split(ponto).map((parte, i) => (
          <span key={i}>
            <span className="inline-block w-[0.8em] text-center">
              {i > 0 && ponto}
            </span>
            {parte}
          </span>
        ))}
      </span>
    </span>
  )
}
