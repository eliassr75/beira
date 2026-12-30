. "$RAIZ/tests/menus-app-comum.sh"
espera 'menus da janela GTK' "$nomes" 'Arquivo,Editar,Visualizar,Ir,Janela,Ajuda'
abrir 0; foto menus-app
afirma 'omite acoes ausentes e desativadas' "$B[0].menu._getMenuItems().map(i=>i.label.text).join()" 'Salvar,Abrir recentes'
js "$B[0].menu.firstMenuItem.activate(null); 1" >/dev/null; sleep .5
afirma 'acao do aplicativo' 'global.display.focus_window.title' Salvo
afirma 'atalho anunciado pelo app' "$B[0].menu.firstMenuItem.get_last_child().text" Ctrl+S
abrir 1; foto opcoes-menu
IT="$B[1].menu._getMenuItems()"
afirma 'separador e opcoes' "$IT.length" 5
marcas="$IT.slice(2).map(i=>!!i._ornamentIcon.icon_name).join()"
afirma 'regua e lista marcadas' "$marcas" true,true,false
tecla Down Down Return; sleep .4
espera 'teclado desmarca regua' "$marcas" false,true,false
abrir 1
tecla Down Down Down Down Return; sleep .4
espera 'grade substitui lista' "$marcas" false,false,true
abrir 1; foto regua
tecla Escape
afirma 'Esc fecha o menu' 'Main.modalCount' 0
ativar 1
afirma 'acao da janela' 'global.display.focus_window.title' 'Primeira editada'
abrir 0
SUB="$B[0].menu._getMenuItems()[1].menu"
js "$SUB.open(); 1" >/dev/null; sleep .4; foto submenu
js "$SUB.firstMenuItem.activate(null); 1" >/dev/null; sleep .4
afirma 'submenu com parametro' 'global.display.focus_window.title' projetos
ativar 4
espera 'segunda janela' 'global.display.focus_window.title' Segunda
espera 'menus da segunda janela' "$B.length" 6
ativar 1
afirma 'acao associada a segunda janela do mesmo app' 'global.display.focus_window.title' 'Segunda editada'
ativar 2
espera 'remove menu sem comandos ativos' "$nomes" 'Arquivo,Editar,Ir,Janela,Ajuda'
janela org.cros.SemMenu 1; sleep 2
afirma 'sem menu exportado mantem acoes locais' "[$B.length,!!$T._app.menu._app].join()" 0,true
js "Main.activateWindow(global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='projetos')); 1" >/dev/null
espera 'volta ao app' "$B.length" 5
abrir 0
js "$S.set_string('shelf-layout','chromeos')" >/dev/null; sleep .8
afirma 'remove menus ao trocar tema' "[!!Main.panel.statusArea['beira-menu-0'],Main.modalCount].join()" false,0
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" "$SAIDA/gtk.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
