. "$RAIZ/tests/menus-app-comum.sh"
espera 'seis menus' "$B.length" 6
js 'global.editor=global.display.focus_window; global.editor.move_to_monitor(1-Main.layoutManager.primaryIndex); 1' >/dev/null; sleep .8
afirma 'painel permanece na tela principal' 'Main.layoutManager.panelBox.x===Main.layoutManager.primaryMonitor.x' true
ativar 1
afirma 'edita na outra tela' 'global.editor.title' 'Primeira editada'
js 'global.editor.move_to_monitor(Main.layoutManager.primaryIndex); global.editor.make_fullscreen(); 1' >/dev/null; sleep 1
afirma 'tela cheia oculta painel' 'Main.layoutManager.panelBox.visible' false
js 'global.editor.unmake_fullscreen(); 1' >/dev/null; sleep 1
afirma 'revela painel com menus' "[Main.layoutManager.panelBox.visible,$B.length].join()" true,6
ativar 0
afirma 'salva ao retornar' 'global.editor.title' Salvo
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
