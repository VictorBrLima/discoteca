import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { ACEITAS_PARA_SER_ADM } from '../../conta/correcoes'
import { PaginaDeTexto } from './PaginaDeTexto'

export function Regras() {
  return (
    <PaginaDeTexto
      titulo="Regras da comunidade"
      abertura="A comunidade existe para falar de música e deixar os dados dos discos cada vez melhores. Discordar de um disco é parte da conversa; atacar uma pessoa não é."
      partes={[
        {
          nome: 'Ao publicar e comentar',
          itens: [
            'Escreva a sua opinião com as suas palavras. Um trecho de outra pessoa leva o crédito.',
            'Fale do disco, não de quem gosta dele. Ofensa, ameaça, assédio e discriminação saem do ar.',
            'Nada de propaganda, spam, links enganosos ou publicações repetidas.',
            'Não publique dados pessoais de ninguém, nem se passe por outra pessoa.',
          ],
        },
        {
          nome: 'Ao sugerir uma correção',
          itens: [
            'Dê um link que prove: o encarte, o site do artista ou da gravadora, uma entrevista, uma crítica publicada.',
            'Na crítica, coloque só o link e a nota. Copiar o texto de outro site não vale.',
            'Corrija o que é fato. O gosto fica na resenha.',
            'O nome, a data, as faixas, os créditos e a capa se corrigem na enciclopédia aberta de onde eles vêm. Sugerir correção traz os links.',
          ],
        },
        {
          nome: 'Ao completar um artista',
          itens: [
            'Envie só foto tirada por você ou que tenha licença livre, com o nome de quem fotografou. Foto achada na internet, sem a licença escrita, não entra.',
            'Escreva a biografia com as suas palavras. Texto copiado não entra.',
            'Conte o que é público: a vida particular de quem é artista não é assunto daqui.',
            'O que você enviou preenche o que falta. Se a enciclopédia aberta passar a ter o dado, vale o dela.',
          ],
        },
        {
          nome: 'Quem confere',
          itens: [
            'Adms de informações aceitam ou recusam cada sugestão, com um motivo quando recusam. Ninguém aprova a própria.',
            'Uma correção aceita aparece para todos, com o @ de quem sugeriu, e pode ser desfeita se surgir uma prova melhor.',
            `Com ${ACEITAS_PARA_SER_ADM} correções aceitas, você pode pedir para ser adm de informações. Quem é responsável pela Discoteca aceita o pedido e pode retirar o papel.`,
          ],
        },
        {
          nome: 'Quando algo passa do limite',
          itens: [
            'Em Mais, numa publicação ou num comentário, você pode denunciar ou bloquear a pessoa. Numa jornada, o Denunciar fica no fim da página. Quem escreveu não fica sabendo quem denunciou.',
            'Quem é responsável pela Discoteca lê as denúncias e decide se a publicação, a jornada ou o comentário fica. Quando uma publicação sai do ar, o motivo aparece se a pessoa tentar publicar de novo, e o registro continua no diário dela. Quando é uma jornada, ninguém mais abre o link, e o motivo aparece em Compartilhar. Quando é um comentário, o texto é apagado e o motivo chega nos avisos.',
            'Quem discordar de uma decisão pode pedir que ela seja revista, pelo contato no fim desta página.',
            <>
              O que a Discoteca guarda está em{' '}
              <Link to="/privacidade" className={LINK}>
                Privacidade
              </Link>
              .
            </>,
          ],
        },
      ]}
    />
  )
}
