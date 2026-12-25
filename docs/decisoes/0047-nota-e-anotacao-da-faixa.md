# 0047. Sua nota e a anotação de cada faixa

Data: 25/12/2026. Segunda parte dos apontamentos do "Mockup e Ideias" (a primeira é a [0046](0046-cabecalhos-e-termos-do-mockup.md)), aprovada no mesmo cartão. Muda a [0029](0029-ouvindo-agora.md) e traz para agora a "nota por faixa", que estava sem fase.

## Decisão

- **Sua nota na tela, a qualquer momento.** As estrelas grandes ficam embaixo de Ouvir no Spotify e salvam no toque, como em Sua escuta. Dar a nota não registra escuta.
- **Três botões por faixa: ♥, anotação e o + das listas,** em Ouvindo agora e no Álbum, a pedido do usuário. O da anotação é um lápis; com nota, a estrela e o número ("★ 4,5"). Só com texto, o lápis fica na cor de destaque.
- **Ele abre uma janela, sem sair da tela:** o título, a faixa e a data de hoje, "Nota da faixa", "Anotação" (até 2.000 caracteres), Apagar e Salvar. No computador, ao lado da lista; até 760px, presa no pé da tela. Fechar com algo por salvar avisa antes.
- **Uma por gravação, sempre editável.** Não é um diário com datas. Vale a regra do ♥ entre edições: a mesma gravação ou, no mesmo álbum, o mesmo título.
- **Até 480px, a duração desce para baixo do título,** para os três botões não o apertarem.
- **Salvar a escuta não tira ninguém da tela.** No pé aparece "Ver a crítica", que a escuta liberou ([0027](0027-critica-depois-da-escuta.md)).
- **No Álbum, o começo do texto** aparece numa linha embaixo da faixa.
- **"Anotação" é o texto da faixa;** "Resenha" continua sendo o do disco, e "Nota", as estrelas.

## Descartado

- **As listas dentro da janela da anotação,** como no primeiro desenho: o usuário quis o + à mão.
- **Cinco estrelas em cada linha:** não cabem no celular e dariam alvos de 9px.

## Consequências

- Tabela nova `anotacoes` (versão 7 do banco), no backup e na sincronização, sem passo no Supabase. Um backup antigo, sem ela, continua válido.
- Ao subir para a versão 7, a próxima sincronização recebe tudo de novo: a versão anterior do app ignorava as anotações vindas de outro aparelho e não voltaria a pedi-las.
- A nota da faixa não entra na média do artista nem em Sua nota do disco.
