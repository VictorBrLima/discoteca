import { Link } from 'react-router'
import { LINK } from '../../componentes/estilos'
import { PaginaDeTexto } from './PaginaDeTexto'

export function Privacidade() {
  return (
    <PaginaDeTexto
      titulo="Privacidade"
      abertura="O que você registra é seu. A Discoteca guarda o que precisa para funcionar, não vende dados, não mostra anúncios e não usa rastreadores de visita."
      partes={[
        {
          nome: 'O que fica guardado',
          itens: [
            'Sem conta, o catálogo só é lido. O que você escolhe no aparelho, como o tema, fica no navegador.',
            'Com conta: o seu e-mail e, se você entra com o Google, o nome e a foto que ele informa.',
            'O que você registra: escutas, notas, resenhas, favoritas, listas e jornadas. Fica no navegador e numa cópia na conta, para abrir em outros aparelhos.',
            'Na comunidade: o seu @, quem você segue, o que curtiu, o que comentou, quem bloqueou, as denúncias que fez e as correções que sugeriu, com o link e o comentário. Também o que enviou para completar um artista, como a foto, guardada sem o lugar e a data que a câmera anota.',
            'Com os avisos ligados, o endereço que o navegador cria para receber as notificações deste aparelho.',
            'Com o Spotify conectado, a permissão dele fica só no aparelho e não vai para o servidor da Discoteca.',
          ],
        },
        {
          nome: 'O que as outras pessoas veem',
          itens: [
            'Das suas escutas, notas, resenhas e listas, só o que você publicar. Você publica uma de cada vez, escolhe se todos veem ou só quem você segue, e pode tirar da comunidade quando quiser.',
            'Os seus comentários nos discos aparecem, com o seu @, para todos os que têm conta, menos para quem você bloqueou. Você pode apagar cada um.',
            'A comparação de gosto com outra pessoa usa só as notas que ela já deixou você ver.',
            'Ao publicar, comentar ou sugerir uma correção pela primeira vez, você escolhe um @. A partir daí, quem tem conta pode achar o seu @, o nome e a foto na busca de pessoas.',
            'Os cinco discos do seu perfil só aparecem para os outros se você escolher mostrar.',
            'Uma jornada que você criou só abre para os outros se você compartilhar, e você escolhe quem abre. Com “Quem tiver o link”, qualquer pessoa com ele vê, sem conta, o seu nome no perfil (ou o @), os discos e o que você escreveu nela. Com “Público geral”, além disso, ela aparece na busca e na página dos artistas que estão nela, e quem tem conta chega ao seu perfil. Em “Só você”, o link deixa de abrir; quem já começou a jornada fica com a cópia.',
            'As suas sugestões de correção, com o link e o comentário, são lidas pelos adms de informações. As aceitas mostram o seu @ para quem tem conta. Numa foto aceita, o nome de quem fotografou aparece para todos.',
            'Os discos em alta somam as escutas de todas as contas, até as que ninguém publicou, sem dizer de quem são.',
            'Quem é responsável pela Discoteca tem acesso ao banco de dados, para manter o serviço e cuidar das denúncias.',
          ],
        },
        {
          nome: 'Quem mais participa',
          itens: [
            'A conta e os dados ficam no Supabase, e o site é publicado no GitHub Pages. O login com o Google passa por ele, e o e-mail com o código sai por um serviço de e-mail.',
            'As informações e as imagens dos discos vêm do MusicBrainz, do Cover Art Archive, do ListenBrainz, do Wikidata, do Wikimedia Commons, da Wikipedia e, para alguns artistas, do Apple Music. O seu navegador as pede direto a eles, que recebem o endereço de internet, como em qualquer site. As suas notas e resenhas não vão nesses pedidos.',
            'Ao trazer as notas de outro site, o arquivo é lido no seu navegador e não é enviado. Só o título, o artista e o ano de cada disco vão ao MusicBrainz, para achar o disco certo.',
            'Se você conecta o Spotify, a Discoteca leva para lá o que você pediu, como as favoritas e as listas.',
          ],
        },
        {
          nome: 'O que você pode fazer',
          itens: [
            <>
              Exportar tudo o que registrou e comentou, na aba{' '}
              <Link to="/configuracoes/backup" className={LINK}>
                Backup
              </Link>{' '}
              das Configurações.
            </>,
            'Apagar a conta, na aba Conta das Configurações. Saem os seus registros, o que você publicou e comentou, as sugestões à espera e as recusadas. As correções aceitas ficam, sem o seu nome, menos as fotos que você tirou, que saem também.',
            'Corrigir ou apagar cada registro a qualquer momento.',
          ],
        },
      ]}
    />
  )
}
