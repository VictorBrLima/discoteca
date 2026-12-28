# 0083. Configurações em quatro abas

28 dez 2026 · aceita · muda a tela das Configurações da [fase-1](../fase-1.md)

As Configurações cresceram a cada fase numa página só, com oito seções empilhadas. O usuário pediu abas, porque achar uma opção exigia rolar tudo.

| Aba | Endereço | Seções |
| --- | --- | --- |
| Conta | `/configuracoes` | Sua conta, Comunidade, Sobre (regras, privacidade e de onde vêm os dados) |
| Preferências | `/configuracoes/preferencias` | Aparência, Opinião primeiro, App e avisos |
| Conexões | `/configuracoes/conexoes` | Spotify, Outros sites |
| Backup | `/configuracoes/backup` | Guardar uma cópia, Recuperar um backup |

- **Quatro, e não uma por seção:** é o que cabe numa linha no celular, sem rolar de lado.
- **Cada aba tem endereço:** o "Fazer backup" do aviso de armazenamento e o link da Privacidade abrem direto a aba Backup; o Voltar de Trazer as suas notas e a volta do Spotify, a aba Conexões.
- **Dentro da aba, o título da seção fica à esquerda e os controles à direita**, como os artistas em Favoritas; até 1000px, o título fica acima.
- **As quatro ficam montadas**, e só a aberta aparece: um envio ao Spotify em curso não se perde ao trocar de aba.
- **Sem conta no build** (Dev e testes), a aba Conta não aparece, e `/configuracoes` abre Preferências.
- **O alerta de armazenamento** fica acima das abas, à vista em todas.
