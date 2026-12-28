# 0110. As jornadas para todos

28 dez 2026 · aceita · completa a [0089](0089-jornadas-proprias.md), a [0103](0103-busca-com-pagina-de-resultados.md) e a [0107](0107-link-das-jornadas.md)

A terceira e última entrega das jornadas próprias: o Público geral. As telas são as da versão 2 aprovada pelo usuário.

## O que foi decidido

- **Público geral é a quarta opção de quem pode abrir.** Abre sem conta, como o link, e aparece na busca e na página dos artistas que estão nela. Tudo continua começando em "Só você".
- **Na página do artista,** no fim da aba Jornada, "Jornadas com Emicida": quatro à vista e "Ver todas", até 20, da mais nova. Sem ranking e sem contagem. Vale a data da primeira vez em que ela foi para todos: fechar e reabrir não a põe na frente.
- **Na busca,** entram nas sugestões, em "Trilhas e jornadas" e no filtro Jornadas, com a ordem da 0103. Respondem pelo nome e, depois, pelo texto, pelos discos e pelos artistas. O desenho tinha uma aba Jornadas; a busca mudou depois dele, e o filtro é essa aba.
- **As próprias não vêm do servidor,** e a que a pessoa já começou não aparece duas vezes na busca.
- **Denunciar** fica no fim da página de toda jornada de outra pessoa, também na que veio só pelo link, e pede a conta. Numa jornada para todos, quem tem conta vê "Ver o perfil de Bia", onde se bloqueia. O bloqueio tira as jornadas dos dois lados.
- **A pessoa dona decide em Correções, Denúncias,** com o texto, a ordem e os motivos à vista. Tirar do ar fecha o link para todos, até para quem a pessoa segue, e ela lê o motivo em Compartilhar. Quem já começou fica com a cópia.
- **Uma denúncia respondida não volta,** a não ser que a jornada tenha mudado depois da resposta.

## No servidor

O mesmo `supabase/jornadas.sql`, que se cola de novo. Agora ele vem depois de `correcoes.sql` e `busca.sql`. Com a versão anterior dele, o Público geral diz que ainda não dá, e o resto segue.

## Limites

- Para devolver ao ar o que saiu, apague o `retirada_motivo` da linha no Table Editor.
- A denúncia de uma jornada que o autor fechou só aparece se ele a abrir de novo.
- Quem teve a jornada tirada do ar pode criar outra igual, que pode ser denunciada de novo, como nas publicações.

## Descartado

- **Curtidas e as mais seguidas primeiro.** O usuário aprovou sem ranking.
- **Aprovar cada jornada antes de aparecer.** As resenhas e as listas também não passam por isso.
