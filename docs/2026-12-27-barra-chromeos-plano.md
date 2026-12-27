# Barra ChromeOS: plano de implementação

**Objetivo:** barra única inferior no estilo ChromeOS para o GNOME 50, como extensão própria.

**Arquitetura:** reposicionar o `Main.panel` original em vez de recriá-lo. Data, status e bandeja continuam sendo os componentes do GNOME; a extensão acrescenta o launcher e a lista de apps. Tudo é desfeito em `disable()`.

**Tecnologia:** GJS (ES modules), St/Clutter, GSettings, CSS do Shell.

**Design:** `2026-12-27-barra-chromeos-design.md`

**Execução:** direta, nesta sessão. Sem commits (não foram pedidos).

## Restrições globais
- UUID `chromeos-shelf@local`; schema `org.gnome.shell.extensions.chromeos-shelf`; `shell-version: ["50"]`; só modo `user`.
- Barra de 48 px, ícones de 32 px, menus com cantos de 24 px. Sem blur e sem timers periódicos.
- No máximo +20 MB de RSS no gnome-shell em relação à sessão padrão.
- Testes só em GNOME headless com HOME de configuração e D-Bus isolados. A sessão real só muda com autorização.

## Fatos verificados no GNOME 50.1
- `LayoutManager._updateBoxes()` devolve o painel ao topo a cada mudança de monitor: reposicionar depois dela.
- Com `panelBox` embaixo, a área útil passa a 1920x(1080 - altura) a partir de y=0.
- `Panel._updatePanel()` reorganiza os itens a cada mudança de sessão: reaplicar a ordem depois dela.
- `BoxPointer.updateArrowSide(St.Side.BOTTOM)` faz o menu abrir para cima.
- `disable-user-extensions` está `true` nesta máquina: a instalação precisa mudar para `false`, e a restauração, devolver o valor.

## Foco de revisão
1. Mudança de resolução ou monitor: a barra continua embaixo.
2. Muitos apps abertos: a lista não cobre a área de status; os ícones encolhem.
3. Bloquear e desbloquear (disable/enable): nada duplicado, nada perdido.
4. Extensões que entram depois na bandeja: o menu também abre para cima.
5. Favorito desinstalado: é ignorado, sem erro.

## Tarefas

### 1. Base de testes e posição da barra
Arquivos: `tests/rodar.sh`, `tests/casos.sh`, `extension/{metadata.json,extension.js,shelf.js,schemas/*.gschema.xml}`
- `Shelf(settings)` com `enable()` e `disable()`; chaves `shelf-height` (i, 48, 36–72) e `icon-size` (i, 32, 20–48), aplicadas ao vivo.
- [ ] Teste: painel em y=1032 com altura 48; área útil 1920x1032; data e status à direita; `activities` oculto.
- [ ] Teste: chamar `_monitorsChanged()` mantém y=1032.
- [ ] Teste: `disable()` devolve y=0, ordem original e `activities` visível.

### 2. Launcher e apps
Arquivos: `extension/launcher.js`, `extension/apps.js`
- `Launcher`: alterna a grade de apps. `AppList(settings)`: favoritos + abertos do `Shell.AppSystem`.
- `acaoDoClique(janelas, focada)` → `'abrir' | 'focar' | 'minimizar' | 'alternar'`, função pura em `extension/logica.js`.
- `tamanhoDoIcone(preferido, n, larguraLivre, folga)` → inteiro entre 16 e o preferido, em `logica.js`.
- [ ] Testes puros com `gjs -m tests/logica.test.js`.
- [ ] Teste: favoritos na ordem; favorito inexistente ignorado; 40 apps não invadem o status.
- [ ] Teste: launcher abre e fecha a grade; a dash do overview fica oculta e volta ao desativar.

### 3. Visual
Arquivos: `extension/stylesheet-light.css`, `extension/stylesheet-dark.css`
- [ ] Capturas em claro e escuro: barra, configurações rápidas, calendário, menu de app, grade e notificação.

### 4. Robustez, RAM e instalação
Arquivos: `instalar.sh`, `restaurar.sh`
- [ ] 20 ciclos de ativar/desativar sem erro no log e sem sobra de atores.
- [ ] RSS com e sem a extensão, em sessões novas, mesma sequência.
- [ ] Instalar e restaurar num ambiente isolado: configurações finais iguais às iniciais.

### 5. Customização
Arquivo: `extension/prefs.js`
- Tamanho da barra e dos ícones; demais opções a combinar com o usuário depois de ver a primeira versão.
