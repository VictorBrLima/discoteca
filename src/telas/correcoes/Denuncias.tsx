// Só para a pessoa dona: as publicações e os comentários denunciados, sem o
// nome de quem denunciou. Manter encerra as denúncias; tirar do ar diz o motivo ao autor.

import { useState } from 'react'
import { Link } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { NaoCarregou } from '../../componentes/NaoCarregou'
import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import { Vazio } from '../../componentes/Vazio'
import type { MotivoDaDenuncia, Publicacao } from '../../conta/comunidade'
import type { ComentarioDenunciado } from '../../conta/conversa'
import type { PublicacaoDenunciada } from '../../conta/correcoes'
import { useDenuncias } from '../../conta/useCorrecoes'
import { useComentariosDenunciados } from '../comunidade/useConversa'
import { PedirMotivo } from './PedirMotivo'
import { useFazer, useFazerNaConversa } from './useFazer'

const MOTIVOS: Record<MotivoDaDenuncia, string> = {
  spam: 'Propaganda ou spam',
  ofensivo: 'Ofensivo ou com ódio',
  outro: 'Outro motivo',
}

const nomeDa = (p: Publicacao) =>
  p.tipo === 'resenha' ? `resenha de ${p.retrato.titulo}` : `lista ${p.nome}`

export function Denuncias() {
  const consulta = useDenuncias()
  const { data: publicacoes, isError } = consulta
  const comentarios = useComentariosDenunciados()
  if (isError || comentarios.isError)
    return (
      <NaoCarregou oQue="as denúncias" consultas={[consulta, comentarios]} />
    )
  if (!publicacoes || !comentarios.data)
    return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (publicacoes.length === 0 && comentarios.data.length === 0)
    return (
      <Vazio
        titulo="Nenhuma denúncia"
        texto="Quando alguém denunciar uma publicação ou um comentário, aparece aqui."
      />
    )
  return (
    <>
      {publicacoes.length > 0 && <Publicacoes denunciadas={publicacoes} />}
      <Comentarios denunciados={comentarios.data} />
    </>
  )
}

function Motivos({ motivos }: Pick<ComentarioDenunciado, 'motivos'>) {
  return (
    <>
      <h3 className="mt-4 tipo-rotulo">Denúncias</h3>
      <ul className="mt-1">
        {motivos.map((m, i) => (
          <li key={i} className="break-words">
            {MOTIVOS[m.motivo]}
            {m.detalhe && `: ${m.detalhe}`}
          </li>
        ))}
      </ul>
    </>
  )
}

function Publicacoes({ denunciadas }: { denunciadas: PublicacaoDenunciada[] }) {
  const { fazer, ocupado } = useFazer()
  const [tirando, setTirando] = useState<Publicacao>()
  return (
    <>
      <ul>
        {denunciadas.map(({ publicacao: p, motivos }) => (
          <li key={p.id} className="border-linha py-5 not-first:border-t">
            <h2 className="tipo-titulo break-words first-letter:uppercase">
              {nomeDa(p)}
            </h2>
            <p className="text-sm text-tinta-suave">
              De{' '}
              <Link
                to={`/pessoa/${p.autor.arroba}`}
                className="text-tinta hover:underline"
              >
                @{p.autor.arroba}
              </Link>
            </p>
            {p.tipo === 'resenha' ? (
              p.resenha ? (
                <TextoDaResenha texto={p.resenha} className="mt-2" />
              ) : (
                <p className="mt-2 text-tinta-suave">Só a nota, sem texto.</p>
              )
            ) : (
              <p className="mt-2 break-words">
                {(p.discos ?? p.itens.map((i) => i.retrato))
                  .map((i) => i.titulo)
                  .join(', ')}
              </p>
            )}
            <Motivos motivos={motivos} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Manter a ${nomeDa(p)}`}
                onClick={() =>
                  void fazer(
                    (s) => s.decidirDenuncia(p.id),
                    'A publicação fica, e as denúncias foram encerradas.',
                  )
                }
                className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
              >
                Manter
              </button>
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Tirar do ar a ${nomeDa(p)}`}
                onClick={() => setTirando(p)}
                className={BOTAO_FANTASMA}
              >
                Tirar do ar
              </button>
            </div>
          </li>
        ))}
      </ul>
      {tirando && (
        <PedirMotivo
          titulo={`Tirar do ar a ${nomeDa(tirando)}?`}
          texto="Ela sai da comunidade e não pode ser publicada de novo. O registro continua no diário da pessoa, que lê o motivo se tentar publicar."
          confirmar="Tirar do ar"
          aoConfirmar={(motivo) =>
            fazer(
              (s) => s.decidirDenuncia(tirando.id, motivo),
              'A publicação saiu do ar.',
            )
          }
          aoFechar={() => setTirando(undefined)}
        />
      )}
    </>
  )
}

function Comentarios({ denunciados }: { denunciados: ComentarioDenunciado[] }) {
  const { fazer, ocupado } = useFazerNaConversa()
  const [tirando, setTirando] = useState<ComentarioDenunciado>()
  const nomeDo = (c: ComentarioDenunciado) =>
    `comentário de @${c.autor.arroba} em ${c.titulo}`
  return (
    <>
      <ul className="border-linha not-first:border-t">
        {denunciados.map((c) => (
          <li key={c.id} className="border-linha py-5 not-first:border-t">
            <h2 className="tipo-titulo break-words">
              Comentário em{' '}
              <Link to={`/album/${c.albumId}`} className="hover:underline">
                {c.titulo}
              </Link>
            </h2>
            <p className="text-sm text-tinta-suave">
              De{' '}
              <Link
                to={`/pessoa/${c.autor.arroba}`}
                className="text-tinta hover:underline"
              >
                @{c.autor.arroba}
              </Link>
            </p>
            <TextoDaResenha texto={c.texto} className="mt-2" />
            <Motivos motivos={c.motivos} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Manter o ${nomeDo(c)}`}
                onClick={() =>
                  void fazer(
                    (s) => s.decidir(c.id),
                    'O comentário fica, e as denúncias foram encerradas.',
                  )
                }
                className={`${BOTAO_SECUNDARIO} disabled:opacity-60`}
              >
                Manter
              </button>
              <button
                type="button"
                disabled={ocupado}
                aria-label={`Tirar do ar o ${nomeDo(c)}`}
                onClick={() => setTirando(c)}
                className={BOTAO_FANTASMA}
              >
                Tirar do ar
              </button>
            </div>
          </li>
        ))}
      </ul>
      {tirando && (
        <PedirMotivo
          titulo={`Tirar do ar o ${nomeDo(tirando)}?`}
          texto="O texto sai e não volta. As respostas ficam, e a pessoa lê o motivo nos avisos dela."
          confirmar="Tirar do ar"
          aoConfirmar={(motivo) =>
            fazer(
              (s) => s.decidir(tirando.id, motivo),
              'O comentário saiu do ar.',
            )
          }
          aoFechar={() => setTirando(undefined)}
        />
      )}
    </>
  )
}
