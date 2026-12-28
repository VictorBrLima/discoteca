import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { ArtistaMB } from '../../api/musicbrainz'
import { useAvisar } from '../../componentes/avisos'
import { useCaminho } from '../../componentes/caminho'
import { Capa } from '../../componentes/Capa'
import {
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
  LINK,
} from '../../componentes/estilos'
import { IconeAlerta, IconeCamera } from '../../componentes/icones'
import { Voltar } from '../../componentes/Voltar'
import type { NovaCorrecao } from '../../conta/correcoes'
import { useAcaoNasCorrecoes } from '../../conta/useCorrecoes'
import { EXPLORAR } from '../../dados/explorar'
import { ehPessoa } from '../../dominio/artista'
import {
  dataDigitada,
  nomeDaParte,
  type Parte,
} from '../../dominio/completarArtista'
import {
  enderecoDaProva,
  type CorrecaoDoArtista,
} from '../../dominio/correcoes'
import { formatarData } from '../../dominio/datas'
import type { DiscoDoArtista } from '../../dominio/discografia'
import { nomeDoGenero } from '../../dominio/generos'
import { hojeLocal } from '../../dominio/registro'
import { DialogoDoPerfil } from '../comunidade/DialogoDoPerfil'
import { useAcoesDaComunidade, useMeuPerfil } from '../comunidade/useComunidade'
import { Problema, textoDoErro } from '../correcoes/errosDoEnvio'
import { prepararFoto } from './prepararFoto'

/** Os limites que o servidor confere. */
const MINIMO_DA_BIO = 80
const MAXIMO_DA_BIO = 1500

const OUTRO = 'outro'
const GENEROS = [...new Set(EXPLORAR.generos.map((g) => nomeDoGenero(g.nome)))]
  .map((nome) => nome[0].toLocaleUpperCase('pt-BR') + nome.slice(1))
  .sort((a, b) => a.localeCompare(b, 'pt-BR'))

interface Envio {
  correcao: NovaCorrecao
  foto?: string
}

/** Uma parte do que falta: os campos, a prova e o envio para a fila. */
export function FormularioDaParte({
  artista,
  parte,
  discos,
  seguinte,
}: {
  artista: ArtistaMB
  parte: Parte
  discos: readonly DiscoDoArtista[]
  /** A próxima parte da lista, para o Pular. */
  seguinte?: Parte
}) {
  const id = useId()
  const formulario = useRef<HTMLFormElement>(null)
  const agir = useAcaoNasCorrecoes()
  const avisar = useAvisar()
  const navegar = useNavigate()
  const { anterior } = useCaminho()
  const comunidade = useAcoesDaComunidade()
  const perfil = useMeuPerfil()
  const [foto, setFoto] = useState<string>()
  const [origemDaFoto, setOrigemDaFoto] = useState<'propria' | 'livre'>(
    'propria',
  )
  const [genero, setGenero] = useState('')
  const [erro, setErro] = useState<{ campo?: string; texto: string }>()
  const [enviando, setEnviando] = useState(false)
  /** Esperam a pessoa escolher o @. */
  const [guardados, setGuardados] = useState<Envio[]>()
  const lista = `/completar/${artista.id}`

  async function escolherFoto(arquivo: File | undefined) {
    if (!arquivo) return
    setErro(undefined)
    try {
      setFoto(await prepararFoto(arquivo))
    } catch {
      setErro({
        campo: 'arquivo',
        texto: 'Não deu para abrir esta foto. Escolha outra, em JPG ou PNG.',
      })
    }
  }

  /** Lê os campos à vista; lança o primeiro problema. */
  function ler(campos: FormData): Envio[] {
    const texto = (nome: string) => String(campos.get(nome) ?? '').trim()
    const link = (nome: string, oQue: string) => {
      const url = enderecoDaProva(texto(nome))
      if (!url)
        throw new Problema(nome, `Cole ${oQue}, começando com https://.`)
      return url
    }
    const data = (nome: string) => {
      const lida = dataDigitada(texto(nome), hojeLocal(new Date()))
      if (!lida)
        throw new Problema(
          nome,
          'Escreva uma data que já passou, como 10/05/1980, 05/1980 ou 1980.',
        )
      return lida
    }
    const prova = () => link('prova', 'o link de uma página que mostre isso')
    const doArtista = (correcao: CorrecaoDoArtista, prova: string) => ({
      ...correcao,
      albumId: artista.id,
      artistaId: artista.id,
      retrato: { titulo: artista.name, artista: artista.name },
      prova,
    })

    switch (parte) {
      case 'foto': {
        if (!foto) throw new Problema('arquivo', 'Escolha a foto.')
        const credito = texto('credito')
        if (credito.length < 2)
          throw new Problema('credito', 'Escreva o nome de quem fotografou.')
        const url =
          origemDaFoto === 'livre'
            ? link('licenca', 'o link da página que mostra a licença')
            : undefined
        return [
          {
            correcao: doArtista(
              {
                campo: 'artista_foto',
                valor: { origem: origemDaFoto, credito, ...(url && { url }) },
              },
              url ?? '',
            ),
            foto: foto.slice(foto.indexOf(',') + 1),
          },
        ]
      }
      case 'biografia': {
        // Como o servidor vai guardar: sem espaços nem linhas repetidas.
        const bio = texto('bio')
          .replace(/[^\S\n]+/g, ' ')
          .replace(/ ?\n\s*/g, '\n')
        if (bio.length < MINIMO_DA_BIO)
          throw new Problema(
            'bio',
            `Escreva um pouco mais: pelo menos ${MINIMO_DA_BIO} letras.`,
          )
        return [
          {
            correcao: doArtista(
              { campo: 'artista_bio', valor: { texto: bio } },
              prova(),
            ),
          },
        ]
      }
      case 'inicio':
        return [
          {
            correcao: doArtista(
              { campo: 'artista_inicio', valor: { data: data('data') } },
              prova(),
            ),
          },
        ]
      case 'origem': {
        const nome = texto('origem')
        if (nome.length < 2)
          throw new Problema('origem', 'Escreva a cidade ou o país.')
        return [
          {
            correcao: doArtista(
              { campo: 'artista_origem', valor: { nome } },
              prova(),
            ),
          },
        ]
      }
      case 'genero': {
        const nome = genero === OUTRO ? texto('outro') : genero
        if (nome.length < 2)
          throw new Problema(
            genero === OUTRO ? 'outro' : 'genero',
            genero === OUTRO ? 'Escreva o gênero.' : 'Escolha o gênero.',
          )
        return [
          {
            correcao: doArtista(
              { campo: 'artista_genero', valor: { nome } },
              prova(),
            ),
          },
        ]
      }
      case 'discos': {
        const preenchidos = discos.filter((d) => texto(d.id))
        if (preenchidos.length === 0)
          throw new Problema(
            discos[0]?.id ?? '',
            'Preencha a data de pelo menos um disco.',
          )
        const datas = preenchidos.map((disco) => ({
          disco,
          data: data(disco.id),
        }))
        const daqui = prova()
        return datas.map(({ disco, data }) => ({
          correcao: {
            campo: 'disco_data',
            valor: { data },
            albumId: disco.id,
            artistaId: artista.id,
            retrato: { titulo: disco.titulo, artista: artista.name },
            prova: daqui,
          },
        }))
      }
    }
  }

  async function mandar(envios: Envio[]) {
    setEnviando(true)
    let foram = 0
    try {
      await agir(async (s) => {
        for (const { correcao, foto } of envios) {
          await s.sugerir(correcao, foto)
          foram++
        }
      })
      avisar({ texto: 'Enviado para análise. A resposta chega em Correções.' })
      // A lista já está atrás: voltar a ela não a deixa duas vezes no caminho.
      if (anterior?.titulo === `Completar ${artista.name}`) void navegar(-1)
      else void navegar(lista, { replace: true })
    } catch (e) {
      setErro({
        // As enviadas saem da lista: sem dizer, pareceriam perdidas.
        texto:
          (foram > 0
            ? `${foram} de ${envios.length} datas foram enviadas. As que faltam continuam aqui. `
            : '') + textoDoErro(e),
      })
      setEnviando(false)
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro(undefined)
    let envios: Envio[]
    try {
      envios = ler(new FormData(evento.currentTarget))
    } catch (e) {
      if (!(e instanceof Problema)) throw e
      setErro({ campo: e.campo, texto: e.message })
      const campo = formulario.current?.elements.namedItem(e.campo)
      if (campo instanceof HTMLElement) campo.focus()
      return
    }
    if (perfil.data === null) setGuardados(envios)
    else void mandar(envios)
  }

  const doCampo = (nome: string, dica = false) => ({
    id: `${id}-${nome}`,
    name: nome,
    'aria-invalid': erro?.campo === nome || undefined,
    'aria-describedby':
      [erro?.campo === nome && `${id}-erro`, dica && `${id}-${nome}-dica`]
        .filter(Boolean)
        .join(' ') || undefined,
  })
  const campo = (
    nome: string,
    rotulo: string,
    entrada: ReactNode,
    dica?: string,
  ) => (
    <div>
      <label htmlFor={`${id}-${nome}`} className="block tipo-rotulo">
        {rotulo}
      </label>
      {entrada}
      {dica && (
        <p id={`${id}-${nome}-dica`} className="mt-2 text-sm text-tinta-suave">
          {dica}
        </p>
      )}
    </div>
  )
  const linha = (
    nome: string,
    rotulo: string,
    dica?: string,
    outros: React.ComponentProps<'input'> = {},
  ) =>
    campo(
      nome,
      rotulo,
      <input
        type="text"
        autoComplete="off"
        {...outros}
        {...doCampo(nome, dica !== undefined)}
        className={`mt-2 ${CAMPO}`}
      />,
      dica,
    )

  return (
    <section aria-labelledby="completar-titulo" className="max-w-[36rem]">
      <Voltar acima={{ para: lista, nome: 'O que falta' }} />
      <h1
        id="completar-titulo"
        tabIndex={-1}
        className="mt-4 tipo-display-compacto break-words outline-none"
      >
        {nomeDaParte(parte, artista.type)}
      </h1>
      <p className="mt-3 text-tinta-suave">{abertura(parte, artista)}</p>
      <form
        ref={formulario}
        onSubmit={enviar}
        noValidate
        className="mt-6 grid gap-5"
      >
        {parte === 'foto' && (
          <>
            <div className="flex items-center gap-4">
              {foto ? (
                <img
                  src={foto}
                  alt="A foto escolhida, como aparece na página"
                  className="size-24 flex-none rounded-full object-cover"
                />
              ) : (
                <span className="grid size-24 flex-none place-items-center rounded-full border border-dashed border-contorno text-tinta-suave">
                  <IconeCamera className="size-7" />
                </span>
              )}
              <div className="min-w-0">
                <label
                  className={`${BOTAO_SECUNDARIO} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-destaque`}
                >
                  {foto ? 'Trocar foto' : 'Escolher foto'}
                  <input
                    {...doCampo('arquivo', true)}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      void escolherFoto(e.currentTarget.files?.[0])
                    }
                    className="sr-only"
                  />
                </label>
                <p
                  id={`${id}-arquivo-dica`}
                  className="mt-2 text-sm text-tinta-suave"
                >
                  JPG ou PNG. O rosto no meio fica melhor.
                </p>
              </div>
            </div>
            <fieldset>
              <legend className="tipo-rotulo">De quem é a foto</legend>
              <div className="mt-1">
                {(
                  [
                    ['propria', 'Eu tirei a foto e deixo a Discoteca usar'],
                    ['livre', 'A foto tem licença livre'],
                  ] as const
                ).map(([valor, texto]) => (
                  <label
                    key={valor}
                    className="flex min-h-11 cursor-pointer items-center gap-3"
                  >
                    <input
                      type="radio"
                      name="origem-da-foto"
                      value={valor}
                      checked={origemDaFoto === valor}
                      onChange={() => {
                        setOrigemDaFoto(valor)
                        setErro(undefined)
                      }}
                      className="size-5 flex-none accent-destaque"
                    />
                    {texto}
                  </label>
                ))}
              </div>
            </fieldset>
            {linha(
              'credito',
              'Nome de quem fotografou',
              'Aparece como crédito na página.',
              { maxLength: 80 },
            )}
            {origemDaFoto === 'livre' &&
              linha(
                'licenca',
                'Página que mostra a licença',
                'Onde a foto está publicada, com a licença escrita.',
                { type: 'url' },
              )}
          </>
        )}
        {parte === 'biografia' &&
          campo(
            'bio',
            'Texto',
            <textarea
              {...doCampo('bio', true)}
              rows={8}
              maxLength={MAXIMO_DA_BIO}
              className="mt-2 w-full rounded-md border border-contorno bg-fundo px-3 py-2 focus:border-destaque aria-invalid:border-2 aria-invalid:border-erro"
            />,
            'Com as suas palavras, até 1.500 letras. Texto copiado não entra.',
          )}
        {parte === 'inicio' &&
          linha('data', 'Data', 'Dia, mês e ano, ou só o ano.', {
            placeholder: 'dia/mês/ano',
          })}
        {parte === 'origem' &&
          linha('origem', 'Cidade ou país', undefined, { maxLength: 60 })}
        {parte === 'genero' && (
          <>
            {campo(
              'genero',
              'Gênero',
              <select
                {...doCampo('genero')}
                value={genero}
                onChange={(e) => {
                  setGenero(e.target.value)
                  setErro(undefined)
                }}
                className={`mt-2 ${CAMPO}`}
              >
                <option value="">Escolha um gênero</option>
                <option value={OUTRO}>Outro, que não está na lista</option>
                {GENEROS.map((nome) => (
                  <option key={nome}>{nome}</option>
                ))}
              </select>,
            )}
            {genero === OUTRO &&
              linha('outro', 'Qual gênero', undefined, { maxLength: 60 })}
          </>
        )}
        {parte === 'discos' && (
          <ul className="border-b border-linha">
            {discos.map((disco) => (
              <li
                key={disco.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-linha py-3"
              >
                <Capa
                  titulo={disco.titulo}
                  releaseGroup={disco.id}
                  className="w-12 flex-none"
                />
                <label
                  htmlFor={`${id}-${disco.id}`}
                  className="min-w-32 flex-1 break-words"
                >
                  {disco.titulo}
                  <span className="block text-sm text-tinta-suave">
                    Na página: {formatarData(disco.data)}
                  </span>
                </label>
                <input
                  {...doCampo(disco.id)}
                  type="text"
                  autoComplete="off"
                  placeholder="dia/mês/ano"
                  className={`${CAMPO} max-w-36`}
                />
              </li>
            ))}
          </ul>
        )}
        {parte !== 'foto' &&
          linha(
            'prova',
            'Link que prova',
            'Uma reportagem, o site do artista ou uma entrevista.',
            { type: 'url' },
          )}

        {erro && (
          <p
            id={`${id}-erro`}
            role="alert"
            className="flex items-start gap-2 font-semibold"
          >
            <IconeAlerta className="mt-0.5 size-5 flex-none text-erro" />
            {erro.texto}
          </p>
        )}
        <p className="text-sm text-tinta-suave">
          Uma pessoa que cuida das informações confere antes de aparecer na
          página, e o seu @ fica junto. Veja as{' '}
          <Link to="/regras" className={LINK}>
            regras da comunidade
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            // Sem saber se a pessoa já tem o @, espera.
            disabled={enviando || perfil.isPending}
            className={BOTAO_PRIMARIO}
          >
            Enviar para análise
          </button>
          {seguinte && (
            <Link
              to={`${lista}/${seguinte}`}
              replace
              className={BOTAO_SECUNDARIO}
            >
              Pular
            </Link>
          )}
        </div>
      </form>
      {guardados && comunidade && (
        <DialogoDoPerfil
          criar={comunidade.criarPerfil}
          confirmar="Guardar e enviar"
          aoCriar={() => void mandar(guardados)}
          aoFechar={() => setGuardados(undefined)}
        />
      )}
    </section>
  )
}

function abertura(parte: Parte, { name: nome, type }: ArtistaMB): string {
  switch (parte) {
    case 'foto':
      return `Uma foto em que dê para reconhecer ${nome}.`
    case 'biografia':
      return `Quem é ${nome}, de onde vem e o que toca.`
    case 'inicio':
      return ehPessoa(type)
        ? `O dia em que ${nome} nasceu.`
        : `Quando ${nome} se formou.`
    case 'origem':
      return `De onde vem ${nome}.`
    case 'genero':
      return `O gênero que melhor descreve ${nome}.`
    case 'discos':
      return 'Quando cada disco saiu pela primeira vez. É a data que põe a discografia em ordem. Preencha só os que você sabe.'
  }
}
