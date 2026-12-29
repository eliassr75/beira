# Beira

**Um jeito mais simples de usar o Ubuntu, com tudo na borda de baixo da tela.**

A Beira começou como uma dock no estilo do ChromeOS e hoje reúne o que você usa o dia todo: abrir e encontrar coisas, arrumar janelas, copiar e capturar, lembrar de tarefas e cuidar da memória e da bateria. É uma extensão do GNOME, e o que muda a sua rotina vem desligado até você escolher.

**Leve:** com as opções de fábrica, somou cerca de 10 MB de memória ao GNOME nos nossos testes. Com quase tudo ligado, 12 MB.

Ubuntu 26.04 · GNOME 50 · Português e inglês · Instalação por usuário

[English](README.en.md)

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="capturas/escuro.png">
  <img src="capturas/claro.png" alt="Área de trabalho com a barra embaixo: launcher à esquerda, apps no centro, data e status à direita">
</picture>
</p>

[Instalar](#instalar) · [Recursos](#recursos) · [Tarefas](#agenda-e-tarefas) · [Uso do computador](#uso-do-computador) · [Atalhos](#atalhos) · [Personalizar](#personalizar) · [Atualizar](#atualizar) · [Privacidade](#privacidade) · [Remover](#remover) · [Limitações](#limitações)

## Instalar

Use o Ubuntu 26.04 com GNOME 50. O instalador confere a versão do GNOME antes de fazer mudanças. Rode os comandos com seu usuário, sem `sudo`.

```bash
git clone https://github.com/eliassr75/beira.git
./beira/instalar.sh
```

Depois, **saia da sessão e entre de novo**.

Se o terminal disser que o `git` não foi encontrado, instale-o com `sudo apt install git` e tente de novo.

<details>
<summary>O que o instalador muda no sistema</summary>

- Desliga a dock do Ubuntu e permite extensões de usuário no GNOME.
- Adiciona dois pequenos ajustes ao systemd do usuário. Eles evitam que o `xdg-desktop-portal` trave entre o logout e o login, o que deixaria os apps sem modo escuro.

</details>

## Recursos

Na primeira sessão, a tela de boas-vindas apresenta as opções principais. Para voltar a elas, clique com o botão direito num espaço vazio da barra e abra **Configurações da barra**. O símbolo ⚙️ indica um recurso que precisa de ativação ou configuração.

| Quero… | Por onde começar |
| --- | --- |
| Dividir a tela entre dois apps | Pressione `Super+Z`, escolha um formato e selecione a segunda janela. |
| Copiar uma frase de um vídeo | Instale o leitor em **Copiar texto da tela** e selecione a área com `Super+Shift+T`. ⚙️ |
| Silenciar avisos enquanto trabalho | Abra as configurações rápidas e escolha 25 minutos de foco. |
| Descobrir qual app está usando memória | Ative **Uso do computador** e clique no novo ícone da barra. ⚙️ |
| Lembrar de algo na hora certa | Ative **Lista de tarefas**, clique na data e use o reloginho da tarefa. ⚙️ |
| Voltar a um trabalho com os mesmos apps | Ative **Mesas com nome** e salve a mesa. ⚙️ |
| Apresentar sem interrupções | Abra as configurações rápidas e ligue o perfil **Apresentação**. |

### Launcher e busca

<img src="capturas/launcher.png" alt="Launcher com busca, apps mais usados e todos os apps" width="380" align="right">

- **Apps:** os mais usados primeiro, e todos os outros logo abaixo.
- **Arquivos:** encontra pelo nome.
- **Contas e unidades:** digite `15% de 200` ou `10 km em milhas`; `Enter` copia o resultado.
- **Web:** pesquisa no Google, DuckDuckGo ou Bing.
- **Pastas:** arraste um app sobre outro para juntar os dois, ou use o botão direito. São as mesmas pastas da grade de aplicativos do GNOME.

<br clear="both">

### Janelas

A barra reúne os favoritos e os apps abertos. Arraste os favoritos para reordenar. Um clique no app em foco minimiza a janela se ela for a única ou alterna entre as janelas se houver várias.

- **Prévias:** passe o mouse no ícone de um app para ver, abrir ou fechar as janelas dele.
- **Visão geral das janelas:** a tela de janelas, busca e apps do GNOME usa as mesmas cores da barra, no claro e no escuro.
- **Alt+Tab:** mostra as janelas em miniatura. Dá para escolher com as setas ou o mouse, e `W` fecha a janela marcada.
- **Encaixe:** arraste uma janela até perto do topo e escolha metade, dois terços ou canto. A barra sugere outra para o espaço que sobrou.
- **Continuar de onde parou:** ao entrar na sessão, oferece reabrir os apps no mesmo lugar.
- **Vários monitores:** a barra aparece em todos.
- **Mesas com nome** ⚙️: crie, renomeie e troque de área ao lado do launcher. As mesas vazias continuam disponíveis.
- **Mesas salvas** ⚙️: guarde uma mesa e abra de novo os mesmos apps, nos mesmos lugares. O que volta dentro de cada app depende dele.
- **Cantos da tela** ⚙️: cada canto pode mostrar as janelas, a área de trabalho ou o launcher.

| Prévias | Encaixe |
| --- | --- |
| <img src="capturas/previas.png" alt="Prévias das janelas de um app" width="400"> | <img src="capturas/encaixes.png" alt="Formatos de encaixe ao arrastar uma janela" width="400"> |

### Copiar, colar e capturar

- **Capturas e downloads:** um botão ao lado da data captura ou grava a tela e mostra os arquivos recentes.
- **Depois da captura:** a imagem aparece no canto, com botões para abrir, copiar o texto, mostrar na pasta ou apagar.
- **Histórico de cópias** ⚙️: os últimos 20 textos, imagens e arquivos copiados. Fixe os que você cola sempre.
- **Nota rápida** ⚙️: um bloquinho na barra que salva sozinho.
- **Emojis** ⚙️: ficam na mesma janela do histórico, com busca em português ou inglês.
- **Texto da tela** ⚙️: copia o texto de imagens e vídeos. O leitor se instala por um botão nas configurações.

| Histórico de cópias | Emojis | Arquivos recentes |
| --- | --- | --- |
| ![Histórico de cópias com itens fixados](capturas/copias.png) | ![Aba de emojis](capturas/emojis.png) | ![Downloads e capturas recentes](capturas/arquivos.png) |

### Configurações rápidas

- **Perfis:** mudam várias opções de uma vez e devolvem tudo ao desligar. Em **Configurações da barra → Sistema**, escolha o que cada um muda.

  | Perfil | O que muda no início |
  | --- | --- |
  | Trabalho | Silencia as notificações e esconde o contador de não lidas |
  | Bateria | Economiza energia e desliga as animações |
  | Apresentação | Silencia as notificações, mantém a tela acesa e oculta a barra |

- **Modo foco:** silencia as notificações por 25 ou 50 minutos e mostra o tempo na barra.
- **Economia de bateria** ⚙️: liga o modo de economia no nível que você escolher, e o anterior volta quando você liga o carregador.
- **Não dormir:** impede a tela de apagar por um tempo ou até você desligar.
- **Luz noturna:** ajusta a intensidade e, se você quiser, liga na hora, sem esperar anoitecer.
- **Volume e brilho:** o indicador das teclas aparece logo acima da barra, no mesmo visual.
- **Volume por app:** fica na seta ao lado do volume geral.
- **Programas em segundo plano** ⚙️: ligue e desligue os serviços que você criou no systemd do usuário, nas configurações rápidas ou num ícone só deles, com a memória que ocupam. Se um deles ficar parado ocupando muita memória, a barra avisa ou o desliga. Veja [como preparar um programa](docs/segundo-plano.md).

### Agenda e tarefas

Clique na data para ver os compromissos das contas on-line do GNOME. Para incluir a previsão, escolha **Cidade do clima** nas configurações. ⚙️

Com **Lista de tarefas** ⚙️, você pode manter até 50 itens abaixo da agenda. Marque o que terminou, apague um item ou use **Limpar feitas**. Desligar a lista oculta as tarefas e preserva o conteúdo.

O reloginho marca um **lembrete**: em 1 hora, amanhã às 9h ou no horário que você digitar. O aviso aparece mesmo no modo foco. Com a tela bloqueada ou o computador desligado, ele espera você voltar.

### Uso do computador

Ative **Uso do computador** ⚙️ para acompanhar memória, swap, processador e espaço livre em disco. O painel ordena os apps pelo uso de memória. Você pode fechar um app ou parar um serviço listado. Salve seu trabalho antes de fechar um app.

O **Aviso de memória** funciona mesmo com o painel desligado. Quando a memória fica baixa, ele sugere o que fechar e espera sua confirmação.

### Notificações e celular

- **Notificações:** aparecem no canto inferior direito, no tamanho que você escolher.
- **Mensagens não lidas:** o número aparece no ícone dos apps que o informam.
- **Celular** ⚙️: mostra a bateria e envia arquivos, com o [GSConnect](https://github.com/GSConnect/gnome-shell-extension-gsconnect) no computador e o KDE Connect no Android.

## Atalhos

| Atalho | O que faz |
| --- | --- |
| `Alt+Tab` | Alterna entre janelas. Com as miniaturas abertas, `W` fecha a selecionada |
| `Super+Z` | Escolhe onde encaixar a janela atual |
| `Super+V` | Abre o histórico de cópias e os emojis ⚙️ |
| `Super+Shift+N` | Abre a nota rápida ⚙️ |
| `Super+Shift+T` | Copia o texto de um pedaço da tela ⚙️ |
| `Ctrl+Alt+/` | Mostra todos os atalhos do teclado, inclusive os seus |

A tecla `Super` abre a visão geral das janelas. Se preferir, ela pode abrir o launcher.

## Personalizar

As opções ficam em cinco páginas: **Barra**, **Janelas**, **Dia a dia**, **Sistema** e **Sobre**. A lupa procura em todas.

Na página **Barra**, ajuste a altura, o tamanho dos ícones, a posição dos apps e a opacidade. Se ativar **Ocultar automaticamente**, encoste o ponteiro na borda inferior para revelar a barra.

- **Cores.** A barra e os menus acompanham o papel de parede e o modo claro ou escuro. Você também pode escolher uma cor fixa ou aplicar a cor de destaque mais próxima do GNOME aos botões e seleções dos apps.
- **Notificações.** Abra **Ver um exemplo** para comparar tamanhos enquanto ajusta.
- **Cópia das configurações.** Em **Sobre**, guarde as opções, os perfis, as tarefas e as mesas salvas num arquivo e carregue em outro computador. O arquivo não tem criptografia. A nota rápida e os itens fixados não vão junto.
- **Fonte.** Escolha entre a fonte do sistema e o Google Sans Flex.
- **Tela de bloqueio** ⚙️. A partir do próximo bloqueio, o papel de parede fica nítido e o relógio acompanha o visual da barra.

### Arquivos com as cores da barra

Ative **App Arquivos no visual da Beira** ⚙️. Depois, saia da sessão e entre de novo. O Nautilus ganha cantos arredondados e acompanha as cores da barra. O alto contraste tem prioridade.

![Nautilus com a moldura azul da Beira e arquivos de exemplo](capturas/nautilus.png)

A versão do GitHub adiciona uma linha de importação ao `~/.config/gtk-4.0/gtk.css` e grava as regras em `beira-arquivos.css`. Desligar a opção remove a importação e a folha reconhecida como da Beira. Se a pasta ou os arquivos forem links simbólicos, ou se já houver uma folha de mesmo nome sem a identificação da Beira, o ajuste é recusado.

### Ícones redondos (opcional)

```bash
./beira/visual.sh icones
```

Para voltar à fonte e aos ícones anteriores:

```bash
./beira/visual.sh desfazer
```

## Atualizar

Uma vez por dia, a barra consulta o GitHub e avisa quando há versão nova. Clique em **Atualizar** no aviso, ou use **Procurar atualização** em **Configurações da barra**, e depois saia da sessão e entre de novo. Nada é instalado sem o seu clique, e o aviso pode ser desligado.

Se a sua versão é anterior à 1.1, atualize uma vez pelo terminal:

```bash
git -C beira pull
./beira/instalar.sh
```

## Privacidade

A barra não envia nada enquanto você digita. Para saber se há versão nova, ela baixa um arquivo público do GitHub uma vez por dia, sem enviar dados seus; como em qualquer site, o GitHub vê o endereço IP. A pesquisa na web só abre quando você a escolhe, e o clima é consultado pelo próprio GNOME.

| O quê | Onde fica |
| --- | --- |
| Histórico de cópias | Só na memória; some ao sair da sessão. O que os gerenciadores de senha marcam como secreto fica de fora |
| Itens fixados | `~/.local/share/chromeos-shelf/fixados.json` |
| Tarefas e emojis recentes | Nas configurações do GNOME (GSettings), nas chaves `task-items` e `recent-emojis` |
| Mesas salvas | Nas configurações do GNOME, na chave `saved-desks`, só com o nome da mesa, os apps e a posição das janelas |
| Nota rápida | `~/.local/share/chromeos-shelf/nota.txt` |
| Apps a reabrir | `~/.local/state/chromeos-shelf/sessao.json`, só com o nome dos apps e a posição das janelas |
| Texto lido da tela | A leitura é feita no seu computador, com o Tesseract |

> [!WARNING]
> Os itens fixados, as tarefas e a nota rápida são gravados sem criptografia. Não guarde senhas neles.

## Remover

Em **Configurações da barra**, use **Restaurar visual original**. A dock, a barra superior, a fonte e os ícones anteriores voltam.

Os itens fixados e a nota rápida continuam gravados; para apagá-los, exclua a pasta `~/.local/share/chromeos-shelf`. As pastas de apps também ficam, na grade do GNOME.

As tarefas ficam nas preferências do GNOME mesmo após a remoção. Para apagá-las, remova os itens no menu da data antes de desinstalar.

Se a tela ficar inutilizável, abra um terminal com `Ctrl+Alt+F3`, entre com seu usuário e rode:

```bash
./beira/restaurar.sh
```

## Limitações

- Só foi testada no Ubuntu 26.04 com GNOME 50.1 e Wayland.
- Em vários monitores, a bandeja, as configurações rápidas e o calendário ficam só no principal. Isso foi testado apenas com monitores virtuais.
- Nas capturas feitas com `Shift+Print` e `Alt+Print`, o aviso continua sendo o do GNOME.
- Ao reabrir apps, o que volta dentro de cada um depende dele.
- Na tela sensível ao toque, use `Super+Z` para encaixar janelas; o arraste foi feito para mouse e touchpad.

## Relatar um problema

Em **Configurações da barra**, use **Ver relatório…**. Ele junta as versões e os erros da barra, sem o nome do seu usuário, para você conferir e colar numa [nova issue](https://github.com/eliassr75/beira/issues/new?template=problema.md). Nada é enviado sozinho.

## Desenvolvimento

Os textos são escritos em português no código, dentro de `tr()`, e a tradução para o inglês fica em `extension/textos.js`. Um teste avisa quando falta alguma.

Para publicar uma versão, aumente `version-name` em `extension/metadata.json`: é por esse número, no ramo `main`, que as barras instaladas sabem que há novidade.

O código da extensão fica em `extension/`. Para rodar os testes num GNOME invisível, sem mexer na sua sessão:

```bash
./tests/tudo.sh
```

O pacote para o site de extensões do GNOME sai de `./empacotar.py`; veja [como publicar](docs/publicar.md).

O teste do portal cria serviços temporários no systemd do usuário e os remove ao terminar.

## Licença e créditos

[GPL-2.0-or-later](LICENSE). Parte do código deriva do [GNOME Shell](https://gitlab.gnome.org/GNOME/gnome-shell).

- Nomes dos emojis: [Unicode CLDR](https://cldr.unicode.org), sob a [licença Unicode](LICENSE-UNICODE).
- Fonte [Google Sans Flex](https://github.com/google/fonts/tree/main/ofl/googlesansflex) (OFL) e ícones [Tela Circle](https://github.com/vinceliuice/Tela-circle-icon-theme): baixados dos autores só se você os ativar; não fazem parte deste projeto.

Projeto independente, sem vínculo com o Google. ChromeOS é marca do Google LLC.
