// Só para a pessoa dona: as publicações denunciadas, sem o nome de quem
// denunciou. Manter encerra as denúncias; tirar do ar diz o motivo ao autor.

import { useState } from 'react'
import { Link } from 'react-router'
import { EscolhendoODisco } from '../../componentes/EscolhendoODisco'
import { BOTAO_FANTASMA, BOTAO_SECUNDARIO } from '../../componentes/estilos'
import { TextoDaResenha } from '../../componentes/TextoDaResenha'
import { Vazio } from '../../componentes/Vazio'
import type { MotivoDaDenuncia, Publicacao } from '../../conta/comunidade'
import { useDenuncias } from '../../conta/useCorrecoes'
import { NaoCarregou } from './NaoCarregou'
import { PedirMotivo } from './PedirMotivo'
import { useFazer } from './useFazer'

const MOTIVOS: Record<MotivoDaDenuncia, string> = {
  spam: 'Propaganda ou spam',
  ofensivo: 'Ofensivo ou com ódio',
  outro: 'Outro motivo',
}

const nomeDa = (p: Publicacao) =>
  p.tipo === 'resenha' ? `resenha de ${p.retrato.titulo}` : `lista ${p.nome}`

export function Denuncias() {
  const { data, isError } = useDenuncias()
  const { fazer, ocupado } = useFazer()
  const [tirando, setTirando] = useState<Publicacao>()
  if (isError) return <NaoCarregou />
  if (!data) return <EscolhendoODisco texto="Carregando…" className="py-8" />
  if (data.length === 0)
    return (
      <Vazio
        titulo="Nenhuma denúncia"
        texto="Quando alguém denunciar uma publicação, ela aparece aqui."
      />
    )
  return (
    <>
      <ul>
        {data.map(({ publicacao: p, motivos }) => (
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
            <h3 className="mt-4 tipo-rotulo">Denúncias</h3>
            <ul className="mt-1">
              {motivos.map((m, i) => (
                <li key={i} className="break-words">
                  {MOTIVOS[m.motivo]}
                  {m.detalhe && `: ${m.detalhe}`}
                </li>
              ))}
            </ul>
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
