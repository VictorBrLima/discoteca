# 0107. O link das jornadas criadas pelas pessoas

28 dez 2026 · aceita · completa a [0089](0089-jornadas-proprias.md) · abre uma leitura sem conta, como a [0060](0060-catalogo-aberto-sem-conta.md)

A segunda de três entregas das jornadas próprias: mandar a jornada a alguém. As telas são as da versão 2 aprovada pelo usuário.

## O que foi decidido

- **Tudo começa fechado.** Em Compartilhar, a pessoa escolhe quem abre: só ela, quem ela segue ou quem tiver o link. A quarta opção, Público geral, vem na terceira entrega.
- **Quem abre vê o nome do perfil** (ou o @), o texto, a ordem e os motivos. A janela diz isso antes de o link ser copiado. Sem perfil, ela pede o @, como nas publicações.
- **O link é um ponteiro.** Mostra sempre a jornada como está na conta. Apagar a jornada o fecha; voltar a "Só você" também, e reabrir devolve o mesmo endereço.
- **O endereço é `/jornada?ver=<nome>-<código>`.** O código são 32 letras e números sorteados, e só ele vale; o nome é para se ler.
- **Começar guarda uma cópia** na conta de quem recebeu, com "Jornada de Bia". Ela não se edita, não muda quando a original muda e continua de quem começou se o link fechar. O Compartilhar dela copia o link de quem criou.
- **Sem conta, a página abre inteira.** Começar pede a conta e, depois do login, a jornada começa sozinha (0070).
- **"As notas de Bia estão escondidas"** só aparece se ela publicou nota de algum dos discos, visível a quem abre. O servidor diz só que há; os valores continuam na aba da comunidade do disco, que abre depois da escuta.
- **O cartaz tem dois formatos,** Stories (1080 × 1920) e Publicação (1080 × 1350), desenhados no aparelho. As capas se ajustam à quantidade; quando não cabem todas, a última diz quantas faltam. Ao enviar a imagem, o link já fica copiado para a figurinha de link.

## No servidor

`supabase/jornadas.sql`, com uma tabela que ninguém lê direto e três funções. Só a que abre o link vale sem conta, e devolve só os campos da jornada. Sem o arquivo, o app diz que ainda não consegue compartilhar, e nada mais muda.

## Limites

- **A prévia do link é a mesma para toda jornada** ("Uma jornada para você ouvir"). O site é de arquivos prontos (0061) e não sabe o nome de cada uma. Um endereço no Supabase não resolve: sem domínio próprio, que é pago, [ele entrega HTML como texto](https://supabase.com/docs/guides/functions/limits). Gerar um arquivo por jornada na publicação poria os códigos num repositório público.
- Ainda não há Denunciar na página do link: vem com o Público geral. Até lá, quem cuida do servidor fecha uma jornada apagando a linha dela em `jornadas_compartilhadas`.

## Descartado

- **Usar a tabela das publicações.** As versões do app já instaladas leriam a jornada como uma resenha.
- **O código no caminho** (`/jornada/<código>`): sem arquivo naquele endereço, o GitHub Pages responde 404, e o link perderia até a prévia geral.
- **Seguir a original ao vivo.** Quem recebeu veria a ordem mudar no meio do caminho.
