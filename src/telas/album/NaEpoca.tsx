// O bloco "Na época" (história 55, decisão 0028), no fim da aba Crítica. Cada
// parte some sem erro quando falta o dado.

import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { formatarData } from '../../dominio/datas'
import { contextoDoEstudo } from '../../dominio/estudo'
import {
  useEpoca,
  useEstudo,
  type DiscoDoEstudo,
  type Epoca,
} from './useEstudo'

const lista = new Intl.ListFormat('pt-BR')

export function NaEpoca({ disco }: { disco: DiscoDoEstudo }) {
  const epoca = useEpoca(disco)
  const artigo = useEstudo(disco)
  // Tudo de uma vez: o bloco não cresce aos pedaços.
  if (!epoca || artigo.isPending) return null

  const contexto = artigo.data && contextoDoEstudo(artigo.data.estudo)
  const { formacao, incompleta, anterior } = epoca
  if (!contexto && !disco.data) return null
  return (
    <section aria-labelledby="na-epoca" className="mt-7">
      <h3 id="na-epoca" className="tipo-titulo">
        Na época
      </h3>
      {contexto && (
        <p
          lang={artigo.data?.idioma === 'en' ? 'en' : undefined}
          className="mt-2.5 leading-relaxed"
        >
          {contexto}
        </p>
      )}
      <dl className="mt-3">
        {disco.data && (
          <Dado nome="Lançamento">{formatarData(disco.data)}</Dado>
        )}
        {formacao.length > 0 && (
          <Dado nome={incompleta ? 'Formação conhecida' : 'Formação'}>
            {lista.format(formacao)}
          </Dado>
        )}
        {anterior && (
          <Dado nome={`Desde ${anterior.titulo}`}>
            {textoDasMudancas(anterior)}
          </Dado>
        )}
      </dl>
      {contexto && (
        <p className="mt-4 text-sm text-tinta-suave">
          Texto da Wikipedia
          {artigo.data?.idioma === 'en' && ', em inglês'}.{' '}
          <Link
            to={`/album/${disco.id}/estudo`}
            className={`${LINK} relative inline-block font-semibold text-tinta after:absolute after:inset-x-0 after:-inset-y-3`}
          >
            Ler o estudo completo
          </Link>
        </p>
      )}
    </section>
  )
}

function Dado({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 border-b border-linha/60 py-2.5 max-[380px]:grid-cols-[7.5rem_minmax(0,1fr)] max-[380px]:gap-x-3">
      <dt className="break-words text-tinta-suave">{nome}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** "2 anos; entrou Taylor Hawkins; saiu William Goldsmith". */
function textoDasMudancas({
  anos,
  entrou,
  saiu,
}: NonNullable<Epoca['anterior']>): string {
  const quem = (um: string, varios: string, nomes: string[]) =>
    nomes.length > 0 &&
    `${nomes.length === 1 ? um : varios} ${lista.format(nomes)}`
  const texto = [
    anos === 0 ? 'no mesmo ano' : anos === 1 ? '1 ano' : `${anos} anos`,
    quem('entrou', 'entraram', entrou),
    quem('saiu', 'saíram', saiu),
  ]
    .filter(Boolean)
    .join('; ')
  return texto[0].toUpperCase() + texto.slice(1)
}
