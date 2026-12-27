# Visual ChromeOS para o GNOME 50: design

Status: aprovado em 2026-12-27 (opção A)

## Objetivo
Deixar o Ubuntu 26.04 bem próximo do ChromeOS: bonito, coeso e leve.

**Não é objetivo:** copiar o launcher do ChromeOS, retematizar apps Snap/Electron ou resolver as travadas por falta de memória (tratadas à parte).
**Seria um fracasso se:** ficasse feio, pesasse na RAM ou fosse difícil de desfazer.

## Ponto de partida
- GNOME Shell 50.1, Wayland, tela 1920x1080.
- Dock do Ubuntu embaixo, ícones de 30 px, e barra superior padrão.
- gnome-shell em cerca de 250 MB (RSS).

## Abordagens
| | Prós | Contras |
|---|---|---|
| **A. Extensão própria (recomendada)** | Visual exato; só o código necessário | Manutenção nossa a cada versão nova do GNOME |
| B. Dash to Panel + tema | Pronta, mantida pela comunidade, declara suporte ao GNOME 50 | Visual limitado ao que ela permite; muitas opções que não usaremos |
| C. Dock do Ubuntu + CSS | Menos trabalho | Não junta as duas barras em uma |

Motivo da A: a fidelidade visual é o pedido principal, e a versão LTS tende a permanecer no GNOME 50, o que reduz o risco de quebra.

## Como fica
    +--------------------------------------------------------------+
    |                          janelas                             |
    +--------------------------------------------------------------+
    | (O)            [Chrome][Telegram][Arquivos]...   (dom 27)(wifi bat 14:30) |
    +--------------------------------------------------------------+

- **Barra:** 48 px, largura total, cor sólida, sempre visível; some em tela cheia.
- **Esquerda:** botão redondo que abre a grade de apps do GNOME.
- **Centro:** favoritos atuais e apps abertos, com indicador embaixo. Clique abre, foca ou minimiza; com várias janelas, alterna entre elas. Botão direito abre o menu do app.
- **Direita:** ícones de bandeja, pílula de data (calendário e notificações) e pílula de status (configurações rápidas).
- **Barra superior:** some. Data, status e bandeja são os componentes originais do GNOME, movidos para baixo.
- **Menus:** abrem para cima, cantos de 24 px, sem blur.
- **Claro/escuro:** segue a preferência do sistema; azul como destaque.
- **Vários monitores:** barra só no principal.

## Visual complementar
- Fonte Google Sans Flex, se a licença permitir; senão, Roboto. Qualquer download é confirmado antes.
- Ícones e cursor: manter Yaru na primeira versão e avaliar depois de ver a barra pronta.
- Apps GTK4: só ajustes leves de cor e cantos.

## Leveza
- Uma única extensão, sem timers de atualização e sem blur.
- Dock do Ubuntu desativada enquanto a extensão estiver ativa.
- Meta: não aumentar a RAM do gnome-shell em mais de 20 MB, medida antes e depois em sessões novas.

## Segurança e reversão
- Tudo em `~/.local/share/gnome-shell/extensions/` e nas configurações do usuário.
- Backup das configurações antes da primeira mudança.
- `restaurar.sh` desativa a extensão, reativa a dock e devolve as configurações. Deve funcionar também por TTY.

## Testes
- Primeiro em sessão isolada do GNOME (`gnome-shell --devkit`; pode exigir o pacote `mutter-dev-bin`).
- Verificar: abrir, focar e minimizar; menus; notificações; bandeja; tela cheia; bloqueio e desbloqueio; claro/escuro; ativar e desativar repetidamente sem erros nem vazamento.
- Na sessão real, é preciso sair e entrar de novo para carregar a extensão.

## Etapa 2: customização (pedida na aprovação)
- Tela de preferências, como a da dock do Ubuntu: tamanho da barra, tamanho dos ícones e outras opções a definir com o usuário.
- Já na etapa 1, esses valores ficam em GSettings e são aplicados ao vivo, para a etapa 2 só acrescentar a tela.

## Etapa 2: decidido e feito (2026-12-27)
- Botão direito na barra ou no launcher: ocultar automaticamente e abrir as configurações.
- Preferências: altura, ícones, ocultar, posição dos apps, cor, opacidade e restaurar o visual original.
- A cor do texto se ajusta à cor escolhida para a barra.
- A instalação também evita que o portal trave no login e deixe os apps sem modo escuro.
