# Beira

**Uma barra unificada ou uma dock flutuante para o Ubuntu.**

A Beira começou como uma dock no estilo do ChromeOS e hoje reúne o que você usa o dia todo: abrir e encontrar coisas, arrumar janelas, copiar e capturar, lembrar de tarefas e cuidar da memória e da bateria. É uma extensão do GNOME, e o que muda a sua rotina vem desligado até você escolher.

**Memória no tema ChromeOS:** com as opções de fábrica, somou cerca de 10 MB de memória ao GNOME nos nossos testes. Com quase tudo ligado, 12 MB.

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

- **Notificações:** aparecem à direita, embaixo no tema ChromeOS e no topo no tema macOS. Você escolhe o tamanho.
- **Mensagens não lidas:** o número aparece no ícone dos apps que o informam.
- **Celular** ⚙️: mostra a bateria e envia arquivos, com o [GSConnect](https://github.com/GSConnect/gnome-shell-extension-gsconnect) no computador e o KDE Connect no Android.

## Atalhos

| Atalho | O que faz |
| --- | --- |
| `Super+Tab` | No tema macOS, abre o [alternador por app](capturas/alternador-macos.png) do GNOME. Use ↓ para ver janelas, → para escolher e solte Super para ativar |
| `Alt+Tab` | Alterna entre janelas. Com as miniaturas abertas, `W` fecha a selecionada |
| `Super+Z` | Escolhe onde encaixar a janela atual |
| `Super+V` | Abre o histórico de cópias e os emojis ⚙️ |
| `Super+Shift+N` | Abre a nota rápida ⚙️ |
| `Super+Shift+T` | Copia o texto de um pedaço da tela ⚙️ |
| `Ctrl+Alt+/` | Mostra todos os atalhos do teclado, inclusive os seus |

A tecla `Super` abre a visão geral das janelas. Se preferir, ela pode abrir o launcher.

## Personalizar

As opções ficam em cinco páginas: **Barra**, **Janelas**, **Dia a dia**, **Sistema** e **Sobre**. A lupa procura em todas.

Em **Barra → Tema da Beira**, escolha o estilo. A troca é imediata e cada tema guarda seu tamanho de ícone.

- **ChromeOS** (padrão) reúne apps, relógio e controles na parte de baixo. Você pode ajustar a altura e alinhar os apps à esquerda ou ao centro.
- **macOS** coloca o menu do sistema, as ações do app em foco, o relógio e os controles no topo do monitor principal. A dock flutuante reúne a grade de apps, favoritos, janelas abertas, Downloads e Lixeira. Passe o ponteiro pela dock para ampliar os ícones próximos. Para poupar a GPU, desligue **Desfoque da dock**.

Na pilha Downloads, selecione um arquivo pelo teclado e pressione **Espaço** para espiar ou **Esc** para fechar a prévia. A prévia usa o [GNOME Sushi opcional](docs/integracoes-macos.md#prévia-de-arquivos). Para abrir em outro aplicativo, arraste o arquivo até um ícone da dock que aceite arquivos.

Arraste o ícone de um app aberto para os favoritos para fixá-lo. Arraste entre os favoritos para mudar a ordem. Soltar um favorito na Lixeira remove apenas o atalho. Na visão geral, passe o ponteiro sobre uma miniatura para ler o título e clique para ativar a janela, inclusive em outra tela.

Em **Barra → Posição da dock**, escolha **Embaixo** (padrão), **Esquerda** ou **Direita**. A opção aparece no tema macOS e vale para todos os monitores com dock. Mudar a posição recria a dock e limpa os apps recentes e o histórico temporário da busca.

O tema macOS também tem:

- **Launcher em páginas:** arraste um app para mudar a ordem ou solte sobre outro para criar uma pasta. Troque de página com dois dedos, a roda do mouse ou `Page Up` e `Page Down`.
- **Central de Controle:** em **Sistema → Central de Controle**, mude a ordem dos blocos, esconda os que não usa e fixe atalhos no painel. O que está tocando aparece ali.
- **Grupos de janelas ao lado:** só o grupo em uso fica na tela; os outros esperam em miniatura na lateral. Vem desligado.
- **Ícones uniformes:** o mesmo contorno para todos os apps. Vem desligado.
- **Painel sem fundo:** o painel de cima mostra o papel de parede, com texto claro ou escuro conforme a imagem. O fundo volta com janela maximizada, em alto contraste ou se a imagem dificultar a leitura.

Nos dois temas, busque **Organizar widgets** no launcher para pôr relógio, calendário, clima e uso do computador sobre o papel de parede.

Veja a [dock à esquerda](capturas/dock-esquerda.png). Arraste o separador em direção ao centro da tela para aumentar os ícones ou em direção à borda para diminuí-los. Com o separador em foco, use as setas ↑ e ↓. Clique em Downloads para ver até nove arquivos recentes ou abrir a pasta. Clique na miniatura ao lado da Lixeira para restaurar uma janela minimizada. As miniaturas ocupam até cerca de um terço da dimensão da tela ao longo da dock.

Em **Barra**, ajuste a ampliação de 0 a 50%, escolha a visualização em leque e ative a ordenação por nome dos nove Downloads mais recentes. Quando faltam espaços para miniaturas, clique em **+N** para escolher uma das janelas restantes.

Quando os apps não cabem na tela, use as setas nas pontas da lista para mudar de página. A lista acompanha o foco do teclado. A ampliação pausa enquanto as setas estão visíveis e volta automaticamente quando há espaço.

Ative **Barra → Apps recentes na dock** para reabrir até três aplicativos fechados. A lista exclui favoritos e apps já abertos. Ela fica só na memória e é apagada ao desligar a opção ou trocar de tema.

Em **Barra → Pastas fixadas → Fixar pasta…**, escolha uma pasta local. O botão de pastas aparece ao lado de Downloads e reúne seus atalhos. **Remover atalho** mantém os arquivos intactos. Os caminhos ficam neste computador e não entram na cópia das preferências.

Clique com o botão direito em um app na dock para escolher uma janela, manter ou remover o atalho, ocultar as janelas ou encerrar o aplicativo. **Ocultar aplicativo** minimiza as janelas desse app, mesmo que outro esteja em foco.

Em **Barra**, o **Modo econômico da dock** pausa desfoque, ampliação, salto e funil e conserva os ajustes individuais. Os atalhos opcionais **Super+Shift+H** e **Super+Shift+Q** ocultam e encerram o aplicativo em foco. Fechar uma janela continua usando a combinação do GNOME.

A busca separa resultados por categoria, mostra miniaturas disponíveis e permite copiar o caminho de um arquivo. O histórico opcional guarda até cinco buscas em memória. Em **Mesas**, use as setas para mudar a ordem ou o botão de janela para enviar a janela em foco a outra mesa.

Veja a [busca em ação](capturas/busca-macos.png) e o [guia para aplicar e desfazer os controles de janela GTK](docs/integracoes-macos.md#janelas-gtk-opcionais).

Arraste um arquivo da pilha Downloads para a Lixeira e confirme o caminho. Esc cancela. Para desfazer, abra a Lixeira e escolha **Restaurar**. Durante compartilhamentos detectados pelo GNOME, a busca rápida, as prévias e os banners ficam ocultos.

Veja [etiquetas coloridas, integração com o Nautilus e recuperação do login](docs/integracoes-macos.md).

Quando o aplicativo em foco exporta menus GTK (GMenu) pelo D-Bus, a barra mostra os menus com ações disponíveis do aplicativo e da janela. Se faltar espaço, eles ficam agrupados em **Menus**. Aplicativos sem essa integração mantêm o menu local.
Os menus mostram as opções marcadas e os atalhos informados pelo aplicativo. Com um menu aberto, use as setas para navegar, Enter para executar e Esc para fechar.

O menu do aplicativo no topo permite minimizar ou fechar a janela ativa e ocultar as janelas do aplicativo. Desative **Efeito de funil ao minimizar e restaurar** para usar a animação padrão do GNOME.

No tema macOS, clique na lupa para buscar apps, arquivos ou fazer contas. Com um só idioma de teclado e o atalho padrão do GNOME, use também `Super+Espaço`. Com vários idiomas, o atalho continua alternando entre eles.

Se ativar **Ocultar automaticamente**, encoste o ponteiro na borda escolhida para revelar a dock. A barra ChromeOS usa a borda inferior. O painel superior permanece visível ao maximizar uma janela.

- **Cores.** A barra e os menus acompanham o papel de parede e o modo claro ou escuro. Você também pode escolher uma cor fixa ou aplicar a cor de destaque mais próxima do GNOME aos botões e seleções dos apps.
- **Notificações.** Abra **Ver um exemplo** para comparar tamanhos enquanto ajusta.
- **Cópia das configurações.** Em **Sobre**, guarde as opções, os perfis, as tarefas e as mesas salvas num arquivo e carregue em outro computador. O arquivo não tem criptografia. A nota rápida e os itens fixados não vão junto.
- **Fonte e ícones por tema.** Na aba Visual, cada tema da Beira guarda os seus. Combinam com o ChromeOS a Google Sans Flex e o Tela Circle; com o macOS, a Inter e o WhiteSur.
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

[Checklist do tema macOS e testes de aceitação](docs/checklist-macos.md)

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
- Fonte [Inter](https://github.com/google/fonts/tree/main/ofl/inter) (OFL) e ícones [WhiteSur](https://github.com/vinceliuice/WhiteSur-icon-theme) (GPL-3.0): também baixados dos autores só se você escolher.
- Fonte [Google Sans Flex](https://github.com/google/fonts/tree/main/ofl/googlesansflex) (OFL) e ícones [Tela Circle](https://github.com/vinceliuice/Tela-circle-icon-theme): baixados dos autores só se você os ativar; não fazem parte deste projeto.

Projeto independente, sem vínculo com o Google. ChromeOS é marca do Google LLC.
