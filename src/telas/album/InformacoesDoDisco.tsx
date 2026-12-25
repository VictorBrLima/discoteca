// Informações do disco (decisão 0063): o que a comunidade corrigiu, com o @ de
// quem sugeriu, e Sugerir correção. Sem o servidor, não aparece.

import { useState } from 'react'
import { Link } from 'react-router'
import { BOTAO_SECUNDARIO, LINK } from '../../componentes/estilos'
import { useMapaDeCorrecoes } from '../../conta/useCorrecoes'
import { useExigirConta } from '../../conta/useVisitante'
import { textoNoDisco } from '../../dominio/correcoes'
import { DialogoDoPerfil } from '../comunidade/DialogoDoPerfil'
import { useAcoesDaComunidade, useMeuPerfil } from '../comunidade/useComunidade'
import { SugerirCorrecao } from '../correcoes/SugerirCorrecao'

export function InformacoesDoDisco({
  disco,
}: {
  disco: { id: string; titulo: string; artista: string; data?: string | null }
}) {
  const { ligado, doDisco } = useMapaDeCorrecoes()
  const exigirConta = useExigirConta()
  const comunidade = useAcoesDaComunidade()
  const perfil = useMeuPerfil()
  const [aberto, setAberto] = useState<'perfil' | 'correcao'>()
  if (!ligado) return null

  const { genero, tags, todas } = doDisco(disco.id)
  return (
    <section
      aria-labelledby="informacoes-do-disco"
      className="mt-12 border-t border-linha pt-9"
    >
      <h2 id="informacoes-do-disco" className="tipo-headline">
        Informações do disco
      </h2>
      {(genero || tags.length > 0) && (
        <dl className="mt-5 grid max-w-[60ch] grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
          {genero && (
            <>
              <dt className="text-tinta-suave">Gênero</dt>
              <dd className="font-semibold break-words first-letter:uppercase">
                {genero}
              </dd>
            </>
          )}
          {tags.length > 0 && (
            <>
              <dt className="text-tinta-suave">Tags</dt>
              <dd className="break-words">{tags.join(', ')}</dd>
            </>
          )}
        </dl>
      )}
      {todas.length > 0 && (
        <>
          <h3 className="mt-6 tipo-titulo">Corrigido pela comunidade</h3>
          <ul className="mt-2">
            {todas.map((c) => (
              <li key={c.id} className="py-1 break-words">
                {textoNoDisco(c)}
                {c.arroba && (
                  <span className="text-tinta-suave">
                    , por{' '}
                    <Link to={`/pessoa/${c.arroba}`} className={LINK}>
                      @{c.arroba}
                    </Link>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-5 max-w-[60ch] text-tinta-suave">
        Algo errado ou faltando? Sugira a correção com um link que prove. Depois
        de conferida, ela vale para todo mundo.
      </p>
      <button
        type="button"
        aria-haspopup="dialog"
        // Sem saber se a pessoa já tem o @, espera.
        disabled={comunidade !== null && perfil.isPending}
        onClick={() => {
          if (exigirConta('sugerir correções')) return
          setAberto(perfil.data === null ? 'perfil' : 'correcao')
        }}
        className={`mt-4 ${BOTAO_SECUNDARIO}`}
      >
        Sugerir correção
      </button>
      {aberto === 'perfil' && comunidade && (
        <DialogoDoPerfil
          criar={comunidade.criarPerfil}
          confirmar="Guardar e continuar"
          aoCriar={() => setAberto('correcao')}
          // Criar também fecha: quem manda é o último.
          aoFechar={() =>
            setAberto((atual) => (atual === 'perfil' ? undefined : atual))
          }
        />
      )}
      {aberto === 'correcao' && (
        <SugerirCorrecao disco={disco} aoFechar={() => setAberto(undefined)} />
      )}
    </section>
  )
}
