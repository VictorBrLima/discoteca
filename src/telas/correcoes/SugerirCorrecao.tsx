// Sugerir uma correção (docs/correcoes.md): escolher o que está errado, dar o
// valor certo e um link que prove. O que é do MusicBrainz se corrige lá.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  BOTAO_FANTASMA,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
  DIALOGO,
  LINK,
} from '../../componentes/estilos'
import { IconeAlerta } from '../../componentes/icones'
import { useAvisar } from '../../componentes/avisos'
import { useEdicaoDoAlbum } from '../../componentes/useEdicaoDoAlbum'
import { ErroDaCorrecao } from '../../conta/correcoes'
import { useAcaoNasCorrecoes } from '../../conta/useCorrecoes'
import { ehDaLoja } from '../../dominio/loja'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import {
  enderecoDaProva,
  MAXIMO_DE_TAGS,
  NOMES_DOS_CAMPOS,
  paginasDoMusicBrainz,
  tagsDoTexto,
  type CampoDaCorrecao,
  type Correcao,
} from '../../dominio/correcoes'
import { notaDe0a100 } from '../../dominio/critica'
import { nomeDaEdicao } from '../../dominio/edicoes'
import { normalizarLinkSpotify } from '../../dominio/spotify'

type Escolha = CampoDaCorrecao | 'musicbrainz'

/** O primeiro campo com problema e o que dizer dele. */
class Problema extends Error {
  readonly campo: string
  constructor(campo: string, mensagem: string) {
    super(mensagem)
    this.campo = campo
  }
}

export function SugerirCorrecao({
  disco,
  aoFechar,
}: {
  disco: { id: string; titulo: string; artista: string; data?: string | null }
  aoFechar: () => void
}) {
  const id = useId()
  const dialogo = useRef<HTMLDialogElement>(null)
  const formulario = useRef<HTMLFormElement>(null)
  const agir = useAcaoNasCorrecoes()
  const avisar = useAvisar()
  const { lido, consulta } = useEdicaoDoAlbum({
    id: disco.id,
    data: disco.data,
  })
  const trilhas = TRILHAS.filter((t) =>
    t.discos.some((d) => d.albumId === disco.id),
  )
  const [escolha, setEscolha] = useState<Escolha>('genero')
  const [erro, setErro] = useState<{ campo?: string; texto: string }>()
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
  }, [])

  const edicoes = (lido?.seletor ?? []).map((opcao) => ({
    id: opcao.edicao.id,
    nome: nomeDaEdicao(opcao, lido?.original ?? null),
    original: opcao === lido?.original,
  }))
  const opcoes: Escolha[] = [
    'genero',
    'tags',
    'spotify',
    'edicao',
    'critica',
    ...(trilhas.length > 0 ? (['trilha'] as const) : []),
    // Um disco da Apple não tem página lá (decisão 0080).
    ...(ehDaLoja(disco.id) ? [] : (['musicbrainz'] as const)),
  ]

  /** Lê os campos à vista; lança o primeiro problema. */
  function lerCorrecao(campos: FormData): Correcao {
    const texto = (nome: string) => String(campos.get(nome) ?? '').trim()
    const edicaoDe = (nome: string) => {
      const achada = edicoes.find((e) => e.id === texto(nome))
      if (!achada) throw new Problema(nome, 'Escolha a edição.')
      return { edicaoId: achada.id, edicao: achada.nome }
    }
    switch (escolha) {
      case 'genero': {
        const nome = texto('genero')
        if (nome.length < 2 || nome.includes(','))
          throw new Problema(
            'genero',
            'Escreva um gênero só. Os outros vão nas tags.',
          )
        return { campo: 'genero', valor: { nome } }
      }
      case 'tags': {
        const nomes = tagsDoTexto(texto('tags'))
        if (nomes.length === 0 || nomes.length > MAXIMO_DE_TAGS)
          throw new Problema(
            'tags',
            `Escreva de 1 a ${MAXIMO_DE_TAGS} tags, separadas por vírgula.`,
          )
        if (nomes.some((n) => n.length < 2 || n.length > 40))
          throw new Problema('tags', 'Cada tag tem de 2 a 40 letras.')
        return { campo: 'tags', valor: { nomes } }
      }
      case 'spotify': {
        const edicao = edicaoDe('edicao')
        const url = normalizarLinkSpotify(texto('spotify'))
        if (!url)
          throw new Problema(
            'spotify',
            'Cole o link de um álbum do Spotify, de open.spotify.com/album.',
          )
        return { campo: 'spotify', valor: { ...edicao, url } }
      }
      case 'edicao':
        return { campo: 'edicao', valor: edicaoDe('edicao') }
      case 'critica': {
        const fonte = texto('fonte')
        if (fonte.length < 2)
          throw new Problema('fonte', 'Escreva quem publicou a crítica.')
        const url = enderecoDaProva(texto('critica'))
        if (!url)
          throw new Problema(
            'critica',
            'Cole o link da crítica, começando com https://.',
          )
        const nota = texto('nota').replace('−', '-')
        if (nota && notaDe0a100(nota) === null)
          throw new Problema(
            'nota',
            'Escreva a nota com a escala, como 8/10, 80% ou B+.',
          )
        return {
          campo: 'critica',
          valor: { fonte, url, ...(nota ? { nota } : {}) },
        }
      }
      default: {
        const trilha = trilhas.find((t) => t.id === texto('trilha'))
        if (!trilha) throw new Problema('trilha', 'Escolha a trilha.')
        return {
          campo: 'trilha',
          valor: { trilhaId: trilha.id, trilha: trilha.nome },
        }
      }
    }
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)
    setErro(undefined)
    try {
      const correcao = lerCorrecao(campos)
      const prova =
        correcao.campo === 'critica'
          ? correcao.valor.url
          : enderecoDaProva(String(campos.get('prova') ?? ''))
      if (!prova)
        throw new Problema(
          'prova',
          'Cole um link que mostre isso, começando com https://.',
        )
      const comentario = String(campos.get('comentario') ?? '').trim()
      setEnviando(true)
      await agir((s) =>
        s.sugerir({
          ...correcao,
          albumId: disco.id,
          retrato: { titulo: disco.titulo, artista: disco.artista },
          prova,
          ...(comentario ? { comentario } : {}),
        }),
      )
      dialogo.current?.close()
      avisar({
        texto: 'Sugestão enviada. A resposta chega em Correções.',
      })
    } catch (e) {
      if (e instanceof Problema) {
        setErro({ campo: e.campo, texto: e.message })
        const campo = formulario.current?.elements.namedItem(e.campo)
        if (campo instanceof HTMLElement) campo.focus()
      } else setErro({ texto: textoDoErro(e) })
    } finally {
      setEnviando(false)
    }
  }

  const doCampo = (nome: string) => ({
    id: `${id}-${nome}`,
    name: nome,
    'aria-invalid': erro?.campo === nome || undefined,
    'aria-describedby': erro?.campo === nome ? `${id}-erro` : undefined,
  })
  const rotulo = (nome: string, texto: string) => (
    <label htmlFor={`${id}-${nome}`} className="block tipo-rotulo">
      {texto}
    </label>
  )
  const escolhiveis = edicoes.filter((e) => escolha !== 'edicao' || !e.original)
  const seletorDeEdicao = (
    <div>
      {rotulo('edicao', escolha === 'edicao' ? 'A original é' : 'Edição')}
      <select {...doCampo('edicao')} className={`mt-2 ${CAMPO}`}>
        {escolhiveis.length === 0 && (
          <option value="">
            {consulta.isError
              ? 'As edições não carregaram'
              : lido
                ? 'A Discoteca só tem uma edição'
                : 'Buscando as edições…'}
          </option>
        )}
        {escolhiveis.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nome}
          </option>
        ))}
      </select>
      {consulta.isError && (
        <button
          type="button"
          onClick={() => void consulta.refetch()}
          className={BOTAO_FANTASMA}
        >
          Buscar as edições de novo
        </button>
      )}
    </div>
  )

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className={DIALOGO}
    >
      <form ref={formulario} onSubmit={(e) => void enviar(e)} noValidate>
        <h2 id={`${id}-titulo`} className="tipo-titulo break-words">
          Sugerir correção em {disco.titulo}
        </h2>
        <fieldset className="mt-4">
          <legend className="tipo-rotulo">O que está errado ou falta</legend>
          <div className="mt-1">
            {opcoes.map((opcao) => (
              <label
                key={opcao}
                className="flex min-h-11 cursor-pointer items-center gap-3"
              >
                <input
                  type="radio"
                  name="escolha"
                  value={opcao}
                  checked={escolha === opcao}
                  onChange={() => {
                    setEscolha(opcao)
                    setErro(undefined)
                  }}
                  className="size-5 flex-none accent-destaque"
                />
                {opcao === 'musicbrainz'
                  ? 'Nome, data, faixas, créditos ou capa'
                  : NOMES_DOS_CAMPOS[opcao]}
              </label>
            ))}
          </div>
        </fieldset>

        {escolha === 'musicbrainz' ? (
          <NoMusicBrainz
            albumId={disco.id}
            edicaoId={lido?.exibida?.edicao.id}
          />
        ) : (
          // A key limpa os campos ao trocar o que se corrige.
          <div key={escolha} className="mt-5 grid gap-5">
            {escolha === 'genero' && (
              <div>
                {rotulo('genero', 'Gênero principal')}
                <input
                  {...doCampo('genero')}
                  type="text"
                  autoComplete="off"
                  maxLength={60}
                  className={`mt-2 ${CAMPO}`}
                />
              </div>
            )}
            {escolha === 'tags' && (
              <div>
                {rotulo('tags', 'Tags, separadas por vírgula')}
                <input
                  {...doCampo('tags')}
                  type="text"
                  autoComplete="off"
                  maxLength={400}
                  className={`mt-2 ${CAMPO}`}
                />
                <p className="mt-2 text-sm text-tinta-suave">
                  A lista inteira: ela entra no lugar da atual.
                </p>
              </div>
            )}
            {escolha === 'spotify' && (
              <>
                {seletorDeEdicao}
                <div>
                  {rotulo('spotify', 'Link do álbum no Spotify')}
                  <input
                    {...doCampo('spotify')}
                    type="url"
                    autoComplete="off"
                    className={`mt-2 ${CAMPO}`}
                  />
                </div>
              </>
            )}
            {escolha === 'edicao' && seletorDeEdicao}
            {escolha === 'critica' && (
              <>
                <div>
                  {rotulo('fonte', 'Quem publicou')}
                  <input
                    {...doCampo('fonte')}
                    type="text"
                    autoComplete="off"
                    maxLength={80}
                    className={`mt-2 ${CAMPO}`}
                  />
                </div>
                <div>
                  {rotulo('critica', 'Link da crítica')}
                  <input
                    {...doCampo('critica')}
                    type="url"
                    autoComplete="off"
                    className={`mt-2 ${CAMPO}`}
                  />
                </div>
                <div>
                  {rotulo('nota', 'Nota, com a escala (opcional)')}
                  <input
                    {...doCampo('nota')}
                    type="text"
                    autoComplete="off"
                    maxLength={12}
                    placeholder="8/10"
                    className={`mt-2 ${CAMPO}`}
                  />
                </div>
              </>
            )}
            {escolha === 'trilha' && (
              <div>
                {rotulo('trilha', 'Tirar da trilha')}
                <select {...doCampo('trilha')} className={`mt-2 ${CAMPO}`}>
                  {trilhas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {escolha !== 'critica' && (
              <div>
                {rotulo('prova', 'Link que prova')}
                <input
                  {...doCampo('prova')}
                  type="url"
                  autoComplete="off"
                  className={`mt-2 ${CAMPO}`}
                />
              </div>
            )}
            <div>
              {rotulo('comentario', 'Comentário (opcional)')}
              <textarea
                id={`${id}-comentario`}
                name="comentario"
                rows={2}
                maxLength={500}
                className="mt-2 w-full rounded-md border border-contorno bg-fundo px-3 py-2 focus:border-destaque"
              />
            </div>
          </div>
        )}

        {erro && (
          <p
            id={`${id}-erro`}
            role="alert"
            className="mt-4 flex items-start gap-2 font-semibold"
          >
            <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
            {erro.texto}
          </p>
        )}
        {escolha !== 'musicbrainz' && (
          <p className="mt-4 text-sm text-tinta-suave">
            Uma pessoa que cuida das informações confere antes de valer, e o seu
            @ aparece junto da correção. Veja as{' '}
            <Link to="/regras" className={LINK}>
              regras da comunidade
            </Link>
            .
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {escolha !== 'musicbrainz' && (
            <button
              type="submit"
              disabled={enviando}
              className={BOTAO_PRIMARIO}
            >
              Enviar sugestão
            </button>
          )}
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className={BOTAO_SECUNDARIO}
          >
            {escolha === 'musicbrainz' ? 'Fechar' : 'Cancelar'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

function textoDoErro(erro: unknown): string {
  switch (erro instanceof ErroDaCorrecao && erro.motivo) {
    case 'limite':
      return 'Você tem 20 sugestões à espera. Aguarde as respostas ou retire alguma em Correções.'
    case 'repetida':
      return 'Você já sugeriu isso neste disco, e a sugestão está à espera.'
    case 'invalida':
      return 'A Discoteca não aceitou um dos campos. Confira os links e tente de novo.'
    default:
      return 'Não deu para enviar. Tente de novo.'
  }
}

function NoMusicBrainz({
  albumId,
  edicaoId,
}: {
  albumId: string
  edicaoId?: string
}) {
  return (
    <div className="mt-5">
      <p className="text-tinta-suave">
        Estes dados vêm de uma enciclopédia aberta de música, que qualquer
        pessoa edita. Corrija lá, com uma conta grátis: a Discoteca mostra a
        mudança depois. Cada link abre a página certa, em inglês.
      </p>
      <ul className="mt-2">
        {paginasDoMusicBrainz(albumId, edicaoId).map(({ nome, url }) => (
          <li key={nome}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center ${LINK}`}
            >
              {nome}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
