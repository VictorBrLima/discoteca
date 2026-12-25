# 0051. Próximo disco depois da escuta e discos já conhecidos

Data: 25/12/2026. Três dos seis achados graves da crítica de design (F1, F5 e F6), que o usuário escolheu corrigir primeiro.

## Decisão

- **Depois da primeira escuta de um disco da jornada, a tela mostra o que vem agora.** O bloco "Agora vem {disco}", no alto do registro, traz Ouvir no Spotify, Abrir disco e Ver a crítica; no último disco, "Jornada completa". A aba Crítica deixa de abrir sozinha nesse caso. Sem jornada, ela continua abrindo, como na [0027](0027-critica-depois-da-escuta.md).
- **Uma escuta pode não ter data.** É o disco que a pessoa já conhecia antes da Discoteca. Ele conta como Ouvido na jornada, na Biblioteca, nas trilhas, na crítica e em "Discos ouvidos" do Perfil. Fica fora do Diário, dos Números, da Retrospectiva e da contagem de escutas, e o Diário e os Números dizem quantos ficaram de fora.
- **"Já conheço alguns" marca vários discos de uma vez**, com nota opcional, ao começar a jornada e na Linha do tempo. O aviso tem Desfazer.
- **Os prêmios de um disco ainda não ouvido ficam trancados na aba Carreira.** Uma linha diz quantos são. Os da carreira toda, sem obra, continuam à mostra. Valem também "Revelar agora" e "Sempre mostrar a crítica".
- **O aviso de que o navegador pode apagar os registros espera a pessoa sair da tela em que registrou**, para não disputar com o próximo disco.

## Por que

- **Escuta sem data, e não uma marca de ouvido.** Ouvido continua calculado a partir das escutas ([0009](0009-status-e-marcadores.md)), sem um segundo caminho para divergir.
- **Sem data, e não com a data de hoje.** Nove discos marcados num dia só estragariam o Diário e os Números.

## Limites

- Na ordem das escutas, a sem data vem antes de qualquer outra: a nota de um dia certo é a que vira Sua nota.
- Uma reescuta sempre tem data: só a primeira escuta do disco pode ficar sem ela.
- Uma escuta sem data não vai à comunidade; a que já estava lá pode ser tirada.
- Um prêmio cuja obra não bate com nenhum disco da discografia continua à mostra, porque não há o que ouvir para abri-lo.
- Um backup com escuta sem data não abre numa versão anterior a esta. Com a conta, um aparelho que ainda não atualizou pode falhar no Diário e nos Números até recarregar; o QA e a produção não se misturam.
