# Beira no GNOME 50

## Arquivos e etiquetas

Na versão do GitHub, **App Arquivos no visual da Beira** aplica uma folha CSS restrita à janela do Nautilus. O tema macOS ajusta a barra lateral, os ícones simbólicos de favoritos e volumes, as ferramentas, o campo de caminho, os menus, a grade e as linhas alternadas. Feche as janelas do Arquivos e aguarde o processo sair para recarregar a folha. O alto contraste desliga a personalização.

No Nautilus 50.2.2 testado, `gsettings range org.gnome.nautilus.preferences default-folder-viewer` oferece lista e grade. CSS altera a apresentação dos componentes existentes. Colunas navegáveis e galeria com seleção sincronizada exigem outra vista e um controlador de navegação. Uma extensão de menu também não cria essas vistas. As operações de cópia, volumes, rede e permissões continuam sob responsabilidade do Nautilus e do GVfs.

O complemento opcional para **Nautilus 4.1 e nautilus-python** acrescenta Etiquetas ao menu de contexto. Execute na raiz do projeto. O link aponta para este checkout e a instalação falha se já houver um arquivo no destino.

```bash
pasta="${XDG_DATA_HOME:-$HOME/.local/share}/nautilus-python/extensions"
mkdir -p "$pasta"
ln -s "$PWD/nautilus/beira_etiquetas.py" "$pasta/beira_etiquetas.py"
```

Depois de reiniciar o Arquivos, selecione arquivos locais e escolha uma cor. Se todos já tiverem a cor, clicar de novo remove a etiqueta. Clique no fundo da pasta e escolha **Etiquetas → Buscar** para filtrar por nome ou caminho. Clique no resultado para revelá-lo ou no sinal de menos para remover a etiqueta.

A base SQLite `$XDG_DATA_HOME/beira/etiquetas.db` usa o endereço local do arquivo. A pasta de dados padrão é `~/.local/share`. Renomear ou mover o arquivo não atualiza a etiqueta e outro arquivo no mesmo caminho pode herdar a indicação. A base contém caminhos em texto simples e continua no computador depois da remoção. O complemento é independente da extensão do Shell e do pacote da loja.

Para remover apenas o link criado acima, execute na mesma raiz e reinicie o Arquivos.

```bash
link="${XDG_DATA_HOME:-$HOME/.local/share}/nautilus-python/extensions/beira_etiquetas.py"
if [ "$(readlink "$link")" = "$PWD/nautilus/beira_etiquetas.py" ]; then unlink "$link"; fi
```

## Prévia de arquivos

O Nautilus e a pilha Downloads podem usar o GNOME Sushi. A Beira chama o serviço local `org.gnome.NautilusPreviewer2` pela sessão D-Bus. O pacote da extensão não instala o serviço. No Ubuntu, para adicioná-lo ao sistema, use `sudo apt install gnome-sushi`. Se você o instalou só para este recurso, pode remover com `sudo apt remove gnome-sushi`. Isso também retira a prévia do Nautilus.

Na pilha Downloads, use Tab até focar o arquivo e pressione Espaço. Esc fecha a janela do Sushi. Sem serviço, a Beira exibe um aviso. O teste da pilha cobriu TXT, PNG, PDF e vídeo Ogg Theora com o Sushi 50.0. Outros formatos dependem dos visualizadores e codecs disponíveis.

Ao arrastar, um arquivo de Downloads sobre o ícone de um app abre nesse app se ele declarar suporte a arquivos ou URIs. O arquivo continua em Downloads. Sobre a Lixeira, um documento pede confirmação e um favorito é desafixado pelo GNOME. Antes de entregar ou descartar o documento a Beira confere se ainda é o mesmo arquivo regular.

## Alternador e mesas

No tema macOS, a Beira aplica o estilo ao alternador por aplicativo do GNOME e mantém a combinação definida em `switch-applications`. No Ubuntu testado, segure Super e pressione Tab. Use ↓ para ver janelas, escolha com as setas e solte Super. Em Mesas, as setas movem uma área de trabalho junto com as janelas. O botão de janela envia a janela em foco para outra mesa.

A tipografia dessas duas superfícies usa Ubuntu Sans da Canonical, fornecida por `fonts-ubuntu` sob Ubuntu Font Licence 1.0. A Beira usa a fonte instalada ou a alternativa sans-serif do sistema. O pacote não inclui fontes nem recursos da Apple.

## Janelas de outros aplicativos

| Superfície | Quem controla | Limite do visual da Beira |
|---|---|---|
| GTK 3 | Tema GTK 3 e decoração escolhida pelo aplicativo | O CSS do Nautilus é GTK 4 e não se aplica |
| GTK 4 e libadwaita | Aplicativo, widgets e provedores CSS | Por padrão, só o Nautilus e as preferências da Beira recebem as regras específicas |
| Qt | Estilo Qt, plataforma e decoração do compositor ou do cliente | A folha GTK não redesenha barras e abas Qt |
| Electron e Chromium | Janela nativa ou moldura e abas desenhadas pelo aplicativo | A moldura própria precisa de opção ou tema no aplicativo |
| Firefox | Barra de abas e controles do navegador ou barra do sistema | A decoração nativa e as abas têm tratamentos separados |

Este mapa descreve o alcance dos estilos. A comparação visual de cada aplicativo exige execução individual. Os atalhos de fechar janela continuam com o GNOME. Ocultar minimiza as janelas do aplicativo e encerrar solicita o fechamento normal, incluindo eventuais confirmações de salvamento.

## Janelas GTK opcionais

Na pasta do projeto, `./janelas.py aplicar` adiciona regras ao CSS do usuário para GTK 3 e GTK 4 e põe os controles de janela à esquerda. Reabra os apps. A mudança vale para toda a conta, inclusive fora da Beira. O script recusa a ativação em alto contraste. Antes de trocar de tema ou ativar alto contraste, rode `./janelas.py desfazer` e reabra os apps. O restaurador também chama essa remoção. Se você editou o bloco gerenciado, confira o arquivo antes de fazer qualquer remoção manual.

![Controles GTK antes e durante a passagem do ponteiro](../capturas/controles-gtk.png)

## Bloqueio e login

O visual de bloqueio da versão do GitHub é opcional. O relógio recebe o estilo do tema, a dock e a busca saem da sessão bloqueada e o GNOME continua responsável por autenticar e exibir as notificações permitidas pelas preferências do usuário. Na sessão desbloqueada, a Beira usa os indicadores de gravação e compartilhamento do Shell para ocultar a busca, as prévias e os banners. Capturas que não acionam esses indicadores ficam fora dessa proteção.

No Ubuntu testado, o GDM 50.3 carrega um recurso de sistema selecionado por `gdm-theme.gresource`. O tema de login afeta todos os usuários. Mantivemos o GDM separado do instalador e da desinstalação. O padrão encontrado foi Yaru em modo automático. Não há alteração do GDM para desfazer ao remover a Beira.

Antes de testar outro tema de login, guarde a saída de `update-alternatives --query gdm-theme.gresource`. Para recuperar a seleção automática desta máquina por terminal, use Ctrl+Alt+F3, entre na conta e confira o recurso antes de restaurar.

```bash
update-alternatives --query gdm-theme.gresource
gresource list /usr/share/gnome-shell/theme/Yaru/gnome-shell-theme.gresource | head
sudo update-alternatives --auto gdm-theme.gresource
readlink -f /usr/share/gnome-shell/gdm-theme.gresource
```

Se o modo anterior era manual, use `sudo update-alternatives --config gdm-theme.gresource` e selecione o caminho registrado. Salve o trabalho antes de reiniciar o computador. Reiniciar o GDM durante o uso encerra as sessões gráficas. A inspeção deste projeto foi somente de leitura.

## Fonte, cursor, sons e papéis de parede

As opções ficam na página **Visual** e mudam o sistema todo. Na versão do GitHub, a fonte e os ícones que combinam com o tema são baixados dos autores só quando você os escolhe. A versão da loja não baixa nada.

| Recurso | Origem | Licença |
| --- | --- | --- |
| Papéis de parede `beira-claro.svg` e `beira-escuro.svg` | Feitos para a Beira | CC0-1.0 |
| Sons | Gerados pela Beira ao ligar a opção, em `~/.local/share/sounds/Beira` | A mesma do projeto |
| Fonte Inter | Baixada de [google/fonts](https://github.com/google/fonts/tree/main/ofl/inter) quando escolhida | SIL OFL 1.1 |
| Ícones WhiteSur | Baixados de [vinceliuice/WhiteSur-icon-theme](https://github.com/vinceliuice/WhiteSur-icon-theme) quando escolhidos | GPL-3.0 |
| Cursores | Temas já instalados no sistema | A de cada pacote, em `/usr/share/doc` |

Desligar os sons devolve o tema de antes e apaga só os arquivos criados pela Beira. Os papéis de parede são copiados para `~/.local/share/backgrounds/beira` e continuam lá se a Beira for removida.
