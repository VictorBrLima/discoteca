// A leitura de um backup (fase-1.md, Backup; histórias 85 e 86): o arquivo
// inteiro é conferido antes de qualquer mudança. Uma falha diz onde está.

import {
  anotacaoValida,
  diaValido,
  notaGuardadaValida,
} from '../dominio/registro'
import { vitrineValida } from '../dominio/perfil'
import { normalizarLinkSpotify } from '../dominio/spotify'
import { TABELAS, type NomeDaTabela } from './banco'
import { FORMATO_DO_BACKUP, VERSAO_DO_BACKUP, type Backup } from './backup'

/** O arquivo não serve; a mensagem é para a tela. */
export class BackupInvalido extends Error {}

type Regra = (valor: unknown) => boolean
type Registro = Record<string, unknown>

const ehObjeto = (v: unknown): v is Registro =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const texto: Regra = (v) => typeof v === 'string'
/** Entra em endereços e chaves: só letras, números, hífen e afins. */
const id: Regra = (v) => typeof v === 'string' && /^[\w-]{1,100}$/.test(v)
const instante: Regra = (v) =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}T/.test(v) &&
  !Number.isNaN(Date.parse(v))
const um =
  (...valores: unknown[]): Regra =>
  (v) =>
    valores.includes(v)
const opcional =
  (regra: Regra): Regra =>
  (v) =>
    v === undefined || regra(v)
const ouNull =
  (regra: Regra): Regra =>
  (v) =>
    v === null || regra(v)
/** Como o MusicBrainz escreve: parcial, com "??" no que falta, ou vazia. */
const dataParcial: Regra = (v) =>
  typeof v === 'string' && /^([\d?]{4}(-[\d?]{2}){0,2})?$/.test(v)
const lista =
  (regra: Regra): Regra =>
  (v) =>
    Array.isArray(v) && v.every(regra)

/** Um objeto de chaves que são ids, com todos os valores passando na regra. */
const mapa =
  (regra: Regra): Regra =>
  (v) =>
    ehObjeto(v) &&
    Object.entries(v).every(([chave, valor]) => id(chave) && regra(valor))
const idDoSpotify: Regra = (v) =>
  typeof v === 'string' && /^[A-Za-z0-9]{22}$/.test(v)
const uriDeFaixa: Regra = (v) =>
  typeof v === 'string' && /^spotify:track:[A-Za-z0-9]{22}$/.test(v)

type Forma = Record<string, Regra>
/** O primeiro campo que não passa; null quando todos passam. */
const campoErrado = (forma: Forma, valor: Registro): string | null =>
  Object.keys(forma).find((campo) => !forma[campo](valor[campo])) ?? null
const objeto =
  (forma: Forma): Regra =>
  (v) =>
    ehObjeto(v) && campoErrado(forma, v) === null

const retratoDeAlbum = objeto({
  albumId: id,
  titulo: texto,
  artista: texto,
  // Um álbum sem crédito no MusicBrainz fica com o artista vazio.
  artistaId: (v) => v === '' || id(v),
  ano: ouNull(Number.isInteger),
  data: opcional(ouNull(dataParcial)),
})
const retratoDeFaixa = objeto({
  titulo: texto,
  posicao: texto,
  album: retratoDeAlbum,
})
/** Os discos de uma lista ou de uma jornada: cada um uma vez só. */
const discosSemRepetir =
  (disco: Regra): Regra =>
  (v) =>
    lista(disco)(v) &&
    new Set((v as { albumId: string }[]).map((d) => d.albumId)).size ===
      (v as unknown[]).length
const nota = opcional(notaGuardadaValida)
const criado = { criadoEm: instante }
const alterado = { ...criado, alteradoEm: instante }
const faixa = {
  id,
  gravacaoId: id,
  albumId: id,
  edicaoId: id,
  retrato: retratoDeFaixa,
  ...criado,
}

const FORMAS: Record<NomeDaTabela, Forma> = {
  escutas: {
    id,
    albumId: id,
    // Sem limite de futuro: o backup pode vir de um fuso à frente deste. Sem
    // data, um disco que o usuário já conhecia (decisão 0051).
    data: opcional((v) => typeof v === 'string' && diaValido(v, '9999-12-31')),
    nota,
    resenha: opcional((v) => typeof v === 'string'),
    retrato: retratoDeAlbum,
    ...alterado,
  },
  jornadas: {
    artistaId: id,
    nome: texto,
    modo: um('essencial', 'completo', 'arqueologo'),
    inicio: texto,
    discos: lista(
      objeto({
        id,
        titulo: texto,
        data: opcional(ouNull(dataParcial)),
        tipo: um(
          'estudio',
          'ep',
          'single',
          'ao-vivo',
          'coletanea',
          'trilha',
          'remix',
          'demo',
          'outros',
        ),
      }),
    ),
    ...alterado,
  },
  biblioteca: {
    albumId: id,
    situacao: opcional(um('quero-ouvir', 'ouvindo', 'abandonado')),
    favorito: opcional(um(true)),
    nota,
    edicaoPreferida: opcional(id),
    retrato: retratoDeAlbum,
    ...alterado,
  },
  favoritas: faixa,
  listas: {
    id,
    nome: texto,
    discos: opcional(discosSemRepetir(retratoDeAlbum)),
    ranking: opcional(um(true)),
    ...alterado,
  },
  itensLista: { ...faixa, listaId: id },
  artistasQueroOuvir: { artistaId: id, retrato: texto, ...criado },
  linksSpotify: {
    edicaoId: id,
    albumId: id,
    // Vira o href de um botão: só um álbum do Spotify, já normalizado.
    url: (v) => typeof v === 'string' && normalizarLinkSpotify(v) === v,
    ...criado,
  },
  revelacoes: {
    alvo: (v) =>
      typeof v === 'string' &&
      /^(disco|artista|estudo-artista):[\w-]+$/.test(v),
    ...criado,
  },
  buscasAbertas: {
    id,
    tipo: um('artista', 'album', 'musica'),
    alvoId: id,
    retrato: objeto({
      nome: texto,
      meta: texto,
      desambiguacao: opcional(texto),
      foto: opcional(texto),
      artistaId: opcional((v) => v === '' || id(v)),
      albumId: opcional(id),
      edicaoId: opcional(id),
    }),
    ...criado,
  },
  configuracoes: { chave: texto },
  rankings: { artistaId: id, ordem: lista(id), alteradoEm: instante },
  seguidos: { artistaId: id, nome: texto, seguidoEm: instante },
  anotacoes: {
    gravacaoId: id,
    albumId: id,
    edicaoId: id,
    retrato: retratoDeFaixa,
    nota,
    texto: opcional((v) => typeof v === 'string' && anotacaoValida(v)),
    ...alterado,
  },
  jornadasProprias: {
    id,
    nome: texto,
    descricao: opcional(texto),
    discos: discosSemRepetir(
      (v) => retratoDeAlbum(v) && opcional(texto)((v as Registro).motivo),
    ),
    ordem: um('lancamento', 'propria'),
    montada: opcional(um(true)),
    fraseDaOrdem: opcional(texto),
    de: opcional(objeto({ codigo: id, autor: texto })),
    ...alterado,
  },
  trilhas: {
    trilhaId: id,
    escondidos: lista(id),
    comecadaEm: instante,
    alteradoEm: instante,
  },
}

const VALORES_DAS_CONFIGURACOES: Record<string, Regra> = {
  sempreMostrarCritica: (v) => typeof v === 'boolean',
  ultimaExportacao: instante,
  lembreteAdiadoAte: instante,
  persistencia: um('concedida', 'recusada', 'indisponivel'),
  avisoDeArmazenamento: (v) => typeof v === 'boolean',
  visaoDaBiblioteca: um('grade', 'lista'),
  vitrine: vitrineValida,
  vitrinePublica: um('todos', 'seguidos', 'ninguem'),
  lancamentosAvisados: objeto({
    conferidoEm: instante,
    artistas: opcional(lista(id)),
    avisos: lista(
      objeto({
        albumId: id,
        titulo: texto,
        artista: texto,
        artistaId: id,
        data: texto,
        achadoEm: instante,
        vistoEm: opcional(instante),
      }),
    ),
  }),
  notificarLancamentos: (v) => typeof v === 'boolean',
  sincronizacao: objeto({ conta: id, recebidoAte: opcional(texto) }),
  boasVindas: (v) => v === true,
  curtidasVistasAte: instante,
  correcoesVistasAte: instante,
  pushAtivo: (v) => typeof v === 'boolean',
  playlistsDoSpotify: mapa(
    objeto({
      playlist: idDoSpotify,
      dono: (v) => typeof v === 'string' && v.length > 0 && v.length <= 100,
    }),
  ),
  spotifyCurtidas: objeto({
    ligado: (v) => typeof v === 'boolean',
    enviadas: mapa(
      objeto({ uri: uriDeFaixa, nossa: (v) => typeof v === 'boolean' }),
    ),
    conta: opcional(texto),
  }),
  spotifyListas: mapa(texto),
  spotifyTodasAsListas: objeto({
    ligado: (v) => typeof v === 'boolean',
    menos: lista(id),
  }),
  spotifyTrazidas: (v) =>
    ehObjeto(v) &&
    Object.entries(v).every(([uri, g]) => uriDeFaixa(uri) && id(g)),
}

const CHAVES: Partial<Record<NomeDaTabela, string>> = {
  jornadas: 'artistaId',
  biblioteca: 'albumId',
  artistasQueroOuvir: 'artistaId',
  linksSpotify: 'edicaoId',
  revelacoes: 'alvo',
  configuracoes: 'chave',
  rankings: 'artistaId',
  trilhas: 'trilhaId',
  seguidos: 'artistaId',
  anotacoes: 'gravacaoId',
}

/** As tabelas que um backup mais antigo pode não ter. */
const OPCIONAIS: readonly NomeDaTabela[] = [
  'rankings',
  'trilhas',
  'seguidos',
  'anotacoes',
  'jornadasProprias',
]

const NAO_E_BACKUP =
  'Este arquivo não é um backup da Discoteca. Escolha um arquivo .json exportado por aqui.'

function conferirTabela(nome: NomeDaTabela, registros: unknown): void {
  const danificado = (onde: string) =>
    new BackupInvalido(
      `O backup está danificado (tabela ${nome}${onde}). Seus dados não mudaram.`,
    )
  if (!Array.isArray(registros)) throw danificado('')
  const vistos = new Set<unknown>()
  registros.forEach((registro: unknown, i) => {
    const onde = `, registro ${i + 1}`
    if (!ehObjeto(registro)) throw danificado(onde)
    const campo = campoErrado(FORMAS[nome], registro)
    if (campo) throw danificado(`${onde}, campo ${campo}`)
    if (nome === 'configuracoes') {
      const regra = Object.hasOwn(
        VALORES_DAS_CONFIGURACOES,
        registro.chave as string,
      )
        ? VALORES_DAS_CONFIGURACOES[registro.chave as string]
        : undefined
      if (!regra?.(registro.valor)) throw danificado(`${onde}, campo valor`)
    }
    const chave = registro[CHAVES[nome] ?? 'id']
    if (vistos.has(chave)) throw danificado(`${onde}, repetido`)
    vistos.add(chave)
  })
}

/** O backup conferido por inteiro; senão, BackupInvalido com a mensagem. */
export function lerBackup(conteudo: string): Backup {
  let lido: unknown
  try {
    lido = JSON.parse(conteudo)
  } catch {
    throw new BackupInvalido(NAO_E_BACKUP)
  }
  if (!ehObjeto(lido) || lido.formato !== FORMATO_DO_BACKUP)
    throw new BackupInvalido(NAO_E_BACKUP)
  if (lido.versao !== VERSAO_DO_BACKUP)
    throw new BackupInvalido(
      'Este backup é de uma versão da Discoteca que este app não conhece. Seus dados não mudaram.',
    )
  const { dados } = lido
  if (!instante(lido.exportadoEm) || !ehObjeto(dados))
    throw new BackupInvalido(NAO_E_BACKUP)
  const estranha = Object.keys(dados).find(
    (nome) => !(TABELAS as readonly string[]).includes(nome),
  )
  if (estranha !== undefined)
    throw new BackupInvalido(
      'O backup tem dados que este app não conhece. Seus dados não mudaram.',
    )
  // Um backup de antes das Fases 4 a 6 não tem os rankings, as trilhas nem
  // os seguidos: valem como vazios.
  for (const nome of OPCIONAIS) dados[nome] ??= []
  for (const nome of TABELAS) conferirTabela(nome, dados[nome])
  return lido as unknown as Backup
}
