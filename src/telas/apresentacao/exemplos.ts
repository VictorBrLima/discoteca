// Os exemplos da página inicial sem conta (decisão 0069). As capas vêm do
// Cover Art Archive e as trilhas são as do app; as pessoas são inventadas, e
// a página diz isso.

import type { ResultadoDaBusca } from '../../componentes/busca/resultados'
import { TRILHAS } from '../../dados/trilhas/catalogo'
import { discosEmOrdem } from '../../dominio/trilhas'

export interface DiscoDeExemplo {
  id: string
  titulo: string
}

/** O disco da abertura, fixo por escolha da usuária. */
export const METEORA = {
  id: '09474d62-17dd-3a4f-98fb-04c65f38a479',
  titulo: 'Meteora',
  artista: 'Linkin Park',
  ano: 2003,
  faixas: [
    'Foreword',
    'Don’t Stay',
    'Somewhere I Belong',
    'Lying from You',
    'Hit the Floor',
    'Easier to Run',
    'Faint',
    'Figure.09',
    'Breaking the Habit',
    'From the Inside',
    'Nobody’s Listening',
    'Session',
    'Numb',
  ],
}

export const OK_COMPUTER = {
  id: 'b1392450-e666-3926-a536-22c65f834433',
  titulo: 'OK Computer',
  spotify: 'https://open.spotify.com/album/6dVIqQ8qmQ5GBnJ9shOYGE',
}

/** A obra do Radiohead, em ordem; o terceiro é o da vez. */
export const OBRA: readonly (DiscoDeExemplo & { ano: number })[] = [
  {
    id: 'cd76f76b-ff15-3784-a71d-4da3078a6851',
    titulo: 'Pablo Honey',
    ano: 1993,
  },
  {
    id: 'b8048f24-c026-3398-b23a-b5e50716cbc7',
    titulo: 'The Bends',
    ano: 1995,
  },
  { id: OK_COMPUTER.id, titulo: OK_COMPUTER.titulo, ano: 1997 },
  { id: 'e75c0549-ad55-39e3-8025-c72c5d4a3c5d', titulo: 'Kid A', ano: 2000 },
  { id: 'bca9280e-28b4-327f-8fe0-fd918579e486', titulo: 'Amnesiac', ano: 2001 },
  {
    id: '5c14fd50-a2f1-3672-9537-b0dad91bea2f',
    titulo: 'Hail to the Thief',
    ano: 2003,
  },
  {
    id: '6e335887-60ba-38f0-95af-fae7774336bf',
    titulo: 'In Rainbows',
    ano: 2007,
  },
  {
    id: '899b6d09-807e-4c18-a6d4-3642e00d6a3d',
    titulo: 'The King of Limbs',
    ano: 2011,
  },
  {
    id: 'bbce0087-d386-4246-a51d-dbcdfdbe8fb2',
    titulo: 'A Moon Shaped Pool',
    ano: 2016,
  },
]

export const RESENHA_DE_EXEMPLO =
  'Envelheceu como um aviso. O lado B é ainda melhor do que eu lembrava.'

/** As duas trilhas da estante, as mesmas do app. */
export const TRILHAS_DA_ESTANTE = ['mpb', 'rock-alternativo'].map((id) => {
  const trilha = TRILHAS.find((t) => t.id === id)!
  return { id, nome: trilha.nome, discos: discosEmOrdem(trilha) }
})

const DISCOS_DAS_TRILHAS: readonly DiscoDeExemplo[] =
  TRILHAS_DA_ESTANTE.flatMap((t) =>
    t.discos.map((d) => ({ id: d.albumId, titulo: d.titulo })),
  )

function discoDasTrilhas(titulo: string): DiscoDeExemplo {
  const disco = DISCOS_DAS_TRILHAS.find((d) => d.titulo === titulo)
  if (!disco) throw new Error(`"${titulo}" saiu das trilhas da estante`)
  return disco
}

/** Os discos do ano de exemplo e da fileira da Comunidade. */
export const COLECAO: readonly DiscoDeExemplo[] = [
  ...DISCOS_DAS_TRILHAS,
  OBRA[3],
  OBRA[6],
  OBRA[4],
]

/** As publicações inventadas; a última carta da pilha é a de quem visita. */
export const PUBLICACOES: readonly {
  quem: string
  fez: string
  titulo: string
  nota?: number
  texto: string
  capas: readonly DiscoDeExemplo[]
}[] = [
  {
    quem: 'Lia',
    fez: 'ouviu',
    titulo: 'Construção',
    nota: 5,
    texto:
      '“Ouvi a faixa-título três vezes seguidas e ainda não achei o chão.”',
    capas: [discoDasTrilhas('Construção')],
  },
  {
    quem: 'Rute',
    fez: 'ouviu',
    titulo: 'Loveless',
    nota: 3.5,
    texto:
      '“Na primeira vez achei que era só barulho. Na terceira, achei a melodia.”',
    capas: [discoDasTrilhas('Loveless')],
  },
  {
    quem: 'Téo',
    fez: 'ouviu',
    titulo: 'Da lama ao caos',
    nota: 4.5,
    texto: '“Entrei pela trilha de MPB e saí procurando maracatu.”',
    capas: [discoDasTrilhas('Da lama ao caos')],
  },
  {
    quem: 'Caio',
    fez: 'publicou a lista',
    titulo: 'Faixas para lavar a louça',
    texto: '14 faixas, de Jorge Ben a Pixies.',
    capas: [
      'A Tábua de Esmeralda',
      'Doolittle',
      'Acabou chorare',
      'Parklife',
    ].map(discoDasTrilhas),
  },
]

/**
 * O que a busca sugere antes da primeira letra: gênero e país, do
 * MusicBrainz, no lugar do país e do tipo dos resultados.
 */
export const SUGESTOES: readonly ResultadoDaBusca[] = [
  {
    aba: 'artistas',
    mbid: 'a74b1b7f-71a5-4011-9441-d0b5e4122711',
    nome: 'Radiohead',
    meta: 'Rock alternativo, Reino Unido',
    foto: 'RadioheadO2211125 composite.jpg',
  },
  {
    aba: 'artistas',
    mbid: '1bfa27e3-0376-4206-a772-4586e25a64f5',
    nome: 'Milton Nascimento',
    meta: 'MPB, Brasil',
    foto: 'Milton do Nascimento (1972).tif',
  },
  {
    aba: 'artistas',
    mbid: 'fc63a914-272d-4b95-9221-61adcce6f793',
    nome: 'Gal Costa',
    meta: 'MPB e Tropicália, Brasil',
    foto: 'Gal Costa Tom Brasil (46108513412).jpg',
  },
  {
    aba: 'artistas',
    mbid: '5b11f4ce-a62d-471e-81fc-a69a8278c7da',
    nome: 'Nirvana',
    meta: 'Grunge, Estados Unidos',
    foto: 'Nirvana around 1992.jpg',
  },
  {
    aba: 'albuns',
    mbid: discoDasTrilhas('Construção').id,
    nome: 'Construção',
    meta: 'Chico Buarque, 1971',
  },
  {
    aba: 'albuns',
    mbid: discoDasTrilhas('Nevermind').id,
    nome: 'Nevermind',
    meta: 'Nirvana, 1991',
  },
  {
    aba: 'albuns',
    mbid: discoDasTrilhas('Da lama ao caos').id,
    nome: 'Da lama ao caos',
    meta: 'Chico Science & Nação Zumbi, 1994',
  },
]

/** De quem são as fotos que a página mostra, no Wikimedia Commons. */
export const CREDITOS_DAS_FOTOS: readonly {
  nome: string
  arquivo: string
  credito: string
}[] = [
  {
    nome: 'Radiohead',
    arquivo: 'RadioheadO2211125 composite.jpg',
    credito: 'Raph_PH, CC BY 4.0',
  },
  {
    nome: 'Milton Nascimento',
    arquivo: 'Milton do Nascimento (1972).tif',
    credito: 'autoria desconhecida, domínio público',
  },
  {
    nome: 'Gal Costa',
    arquivo: 'Gal Costa Tom Brasil (46108513412).jpg',
    credito: 'Teca Lamboglia, CC BY 2.0',
  },
  {
    nome: 'Nirvana',
    arquivo: 'Nirvana around 1992.jpg',
    credito: 'P.B. Rage, CC BY-SA 2.0',
  },
]
