# Barra ChromeOS para GNOME

Uma barra única na parte de baixo da tela, no estilo do ChromeOS, para o Ubuntu 26.04 (GNOME 50). Leve, sem blur e com uma única extensão.

*A lightweight ChromeOS-style bottom shelf for GNOME 50 / Ubuntu 26.04. The interface is in Brazilian Portuguese.*

![Barra no modo escuro](capturas/escuro.png)

![Barra no modo claro](capturas/claro.png)

## O que ela faz

- Junta a dock e a barra superior em uma só: launcher à esquerda, apps no centro, data e status à direita.
- O launcher abre um painel com busca, apps mais usados e todos os apps. O botão direito num app fixa ou abre outra janela.
- A busca do launcher também acha arquivos pelo nome (opcional), faz contas (`15% de 200`) e converte unidades (`10 km em milhas`). `Enter` copia o resultado.
- Pesquisa na web pelo launcher, no Google, DuckDuckGo ou Bing (opcional), e abre endereços digitados. Nada é enviado enquanto você digita.
- Clique no app abre, foca ou minimiza; com várias janelas, alterna entre elas.
- Mostra prévias das janelas ao passar o mouse no ícone: clique para abrir ou feche pelo X.
- Captura ou grava a tela por um botão ao lado da data, que também reúne downloads, capturas e gravações recentes, para abrir ou copiar.
- Continua de onde parou: ao entrar na sessão, oferece reabrir os apps que estavam abertos, no mesmo lugar (opcional). Só o nome do app e a posição da janela são gravados, em `~/.local/state/chromeos-shelf/sessao.json`. O que volta dentro de cada app depende dele.
- Guarda grupos de apps: arrume as janelas, guarde-as como grupo no launcher e abra tudo de novo com um clique, cada uma no seu lugar. Só o nome do app e a posição da janela são gravados, em `~/.local/share/chromeos-shelf/grupos.json`.
- Copia o texto de um pedaço da tela, mesmo de imagens e vídeos (`Super+Shift+T`). A leitura é feita no seu computador, com o Tesseract, que se instala por um botão nas configurações da barra.
- Mostra o volume de cada app que está tocando, na seta ao lado do volume geral.
- Reúne todos os atalhos do teclado numa tela com busca (`Ctrl+Alt+/`), com as combinações que você mudou ou criou.
- Dá nome às áreas de trabalho e mostra a atual ao lado do launcher (opcional). Ligada, a opção torna as áreas fixas; ao desligar, volta a configuração anterior.
- Mostra a bateria do celular e envia arquivos para ele (opcional), com o [GSConnect](https://github.com/GSConnect/gnome-shell-extension-gsconnect) no computador e o KDE Connect no Android.
- Guarda um histórico do que foi copiado (opcional, `Super+V`): textos, imagens e arquivos, só na memória. O que os gerenciadores de senha marcam como secreto fica de fora.
- Fixa textos e arquivos que você cola sempre. Só eles são gravados em disco, sem criptografia, em `~/.local/share/chromeos-shelf/fixados.json`: não fixe senhas.
- Tem uma aba de emojis no mesmo `Super+V`, com busca em português.
- Tem um modo foco nas configurações rápidas: silencia as notificações por 25 ou 50 minutos e mostra o tempo na barra.
- Põe um botão de ligar e desligar nas configurações rápidas para os programas em segundo plano que você criou no systemd do usuário (opcional). Se houver um atalho de app com o mesmo nome, usa o nome, o ícone e o comando dele.
- Percebe quando um desses programas fica ligado sem trabalhar e ocupa muita memória: avisa, ou desliga sozinho, como você preferir.
- Tem um botão "Não dormir", que impede a tela de apagar por um tempo ou até você desligar, e a intensidade da luz noturna no botão dela. Ligada de dia, a luz noturna vale na hora, sem esperar anoitecer.
- Mostra no menu da data os compromissos dos próximos dias, vindos das contas on-line do sistema, e o clima (opcional). O clima só é consultado depois que você escolhe a cidade; quem busca a previsão é o próprio GNOME.
- Dá uma ação a cada canto da tela principal: ver as janelas, mostrar a área de trabalho ou abrir o launcher (opcional).
- Mostra o número de mensagens não lidas no ícone dos apps que o informam (opcional).
- Aparece em todos os monitores (opcional). Nos secundários, mostra o launcher, os apps e a hora.
- Encaixa janelas: arraste até perto do topo, ou use `Super+Z`, e escolha metade, dois terços, canto ou janela flutuante. Depois, sugere outra janela para o espaço que sobrou (opcional).
- Avisa quando a memória está acabando, antes de o computador travar, e oferece fechar o que mais pesa (opcional). Nada é fechado sem o seu clique.
- Minimiza e restaura cada janela na direção do seu ícone na barra.
- Mostra as notificações no canto inferior direito, logo acima da barra.
- Acompanha o modo claro e o escuro, e pega o tom do papel de parede (opcional). A cor de destaque do sistema também pode acompanhar a imagem.
- Usa os componentes do próprio GNOME para calendário, notificações e configurações rápidas, movidos para baixo.
- Não pesa mais que a dock do Ubuntu: nas medições, a interface ficou em 286–287 MB, contra 288–292 MB com a dock.

| Launcher | Prévias das janelas |
| --- | --- |
| ![Launcher com busca e apps](capturas/launcher.png) | ![Prévias das janelas de um app](capturas/previas.png) |

| Histórico de cópias | Emojis |
| --- | --- |
| ![Histórico de cópias com itens fixados](capturas/copias.png) | ![Aba de emojis](capturas/emojis.png) |

| Arquivos recentes | Encaixe de janelas |
| --- | --- |
| ![Downloads e capturas recentes](capturas/arquivos.png) | ![Formatos de encaixe ao arrastar uma janela](capturas/encaixes.png) |

## Instalar

```bash
git clone https://github.com/eliassr75/chromeos-shelf.git
```

```bash
./chromeos-shelf/instalar.sh
```

Depois, saia da sessão e entre de novo. Não precisa de `sudo`: tudo fica na sua pasta de usuário.

O instalador desliga a dock do Ubuntu, permite extensões de usuário no GNOME e adiciona dois pequenos ajustes ao systemd do usuário. Eles evitam que o `xdg-desktop-portal` trave entre o logout e o login, o que deixa os apps sem modo escuro.

## Personalizar

Clique com o botão direito numa área vazia da barra e escolha **Configurações da barra**: altura, tamanho dos ícones, ocultar automaticamente, tecla Super, prévias das janelas, encaixe de janelas, cantos da tela, pesquisa na web, calendário e clima, aviso de memória, programas em segundo plano, capturas e arquivos recentes, continuar de onde parou, mesas com nome, celular, leitor de texto, histórico de cópias, posição dos apps, tamanho das notificações, cores do papel de parede, cor e opacidade.

![Preferências](capturas/preferencias.png)

### Fonte e ícones (opcional)

A fonte do ChromeOS liga e desliga em **Configurações da barra → Aparência**. Para os ícones redondos:

```bash
./chromeos-shelf/visual.sh icones
```

São baixados a fonte [Google Sans Flex](https://github.com/google/fonts/tree/main/ofl/googlesansflex) (licença OFL) e os ícones [Tela Circle](https://github.com/vinceliuice/Tela-circle-icon-theme), direto dos repositórios dos autores. Eles não fazem parte deste projeto. Para voltar aos anteriores, use `visual.sh desfazer`; restaurar o visual original também os devolve.

## Remover

Em **Configurações da barra**, use **Restaurar visual original**. Se a tela ficar inutilizável, abra um terminal com `Ctrl+Alt+F3` e rode `./chromeos-shelf/restaurar.sh`.

## Limitações

- Só foi testada no Ubuntu 26.04 com GNOME 50.1 e Wayland.
- A bandeja, as configurações rápidas e o calendário ficam só na barra do monitor principal.
- O uso em vários monitores foi testado apenas com monitores virtuais.
- O celular foi testado apenas com um GSConnect simulado.
- O encaixe por arraste foi feito para mouse e touchpad; na tela sensível ao toque, use `Super+Z`.

## Testes

`tests/tudo.sh` roda a barra num GNOME invisível, com configuração isolada, sem tocar na sua sessão. O teste do portal cria serviços temporários no systemd do usuário e os remove ao terminar.

## Licença

GPL-2.0-or-later. Parte do código deriva do [GNOME Shell](https://gitlab.gnome.org/GNOME/gnome-shell).

Os nomes dos emojis em `extension/emojis.json` vêm do [Unicode CLDR](https://cldr.unicode.org), sob a licença em `LICENSE-UNICODE`.

Projeto independente, sem vínculo com o Google. ChromeOS é marca do Google LLC.
