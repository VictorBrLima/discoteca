import type { ReactNode } from 'react'
import { LINK } from '../../componentes/estilos'
import { PaginaDeTexto } from './PaginaDeTexto'

function Fora({ para, children }: { para: string; children: ReactNode }) {
  return (
    <a href={para} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  )
}

/**
 * O único lugar, com a Privacidade, que nomeia as fontes (decisão 0070). As
 * licenças pedem crédito para o texto da Wikipedia, as fotos do Commons e os
 * gêneros e as notas do MusicBrainz.
 */
export function Fontes() {
  return (
    <PaginaDeTexto
      titulo="De onde vêm os dados"
      abertura="A Discoteca junta informações de projetos abertos, mantidos por gente que gosta de música. Aqui está o crédito de cada um."
      partes={[
        {
          nome: 'Os discos e os artistas',
          itens: [
            <>
              Nomes, datas, edições, faixas, créditos e links para ouvir vêm do{' '}
              <Fora para="https://musicbrainz.org">MusicBrainz</Fora>, uma
              enciclopédia aberta de música, em domínio público.
            </>,
            <>
              Quando o MusicBrainz não tem nenhum disco de um artista, os
              discos, as faixas, as datas e as capas vêm do{' '}
              <Fora para="https://music.apple.com/br">Apple Music</Fora>, com o
              selo que leva a ele. Todos os direitos são da Apple e de quem fez
              cada disco.
            </>,
            <>
              Os gêneros, as tags e as notas do público também são do
              MusicBrainz, sob a licença{' '}
              <Fora para="https://creativecommons.org/licenses/by-nc-sa/3.0/deed.pt-br">
                CC BY-NC-SA 3.0
              </Fora>
              . A Discoteca traduz os nomes dos gêneros e mostra as notas de 0 a
              5.
            </>,
            <>
              Os prêmios, as notas da crítica e parte dos dados dos artistas vêm
              do <Fora para="https://www.wikidata.org">Wikidata</Fora>.
            </>,
            'As correções aceitas são da comunidade da Discoteca, com o @ de quem sugeriu.',
          ],
        },
        {
          nome: 'Os textos',
          itens: [
            <>
              As biografias, os estudos e o Na época usam artigos da{' '}
              <Fora para="https://pt.wikipedia.org">Wikipedia</Fora>, sob a
              licença{' '}
              <Fora para="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br">
                CC BY-SA 4.0
              </Fora>
              . Cada página inteira traz o link do artigo.
            </>,
            'As trilhas são escritas pela Discoteca, com a fonte de cada disco ao lado dele.',
          ],
        },
        {
          nome: 'As imagens',
          itens: [
            <>
              As capas vêm do{' '}
              <Fora para="https://coverartarchive.org">Cover Art Archive</Fora>.
              Os direitos são de quem as fez.
            </>,
            <>
              As fotos dos artistas vêm do{' '}
              <Fora para="https://commons.wikimedia.org">
                Wikimedia Commons
              </Fora>
              . O autor e a licença de cada uma estão na página dela, lá.
            </>,
          ],
        },
        {
          nome: 'O que está em alta',
          itens: [
            <>
              Os mais ouvidos no mundo vêm do{' '}
              <Fora para="https://listenbrainz.org">ListenBrainz</Fora>; os de
              cada país, da lista de mais tocados da Apple Music.
            </>,
          ],
        },
      ]}
    />
  )
}
