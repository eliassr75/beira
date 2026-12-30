S="$EXT._settings"; M="$EXT._barras._topo._app.menu"
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep 1
janela org.cros.Menu 3; sleep 2
J="global.get_window_actors().map(a=>a.meta_window).filter(w=>w.get_title()?.startsWith('org.cros.Menu '))"
visiveis="$J.filter(w=>!w.minimized).length"
acao(){
    js "$M.open(); 1" >/dev/null; sleep .4
    afirma "$1 disponivel" "$M.firstMenuItem._getMenuItems().some(i=>i.visible && i.label.text==='$1')" true
    js "$M.firstMenuItem._getMenuItems().find(i=>i.label.text==='$1').activate(null); 1" >/dev/null; sleep 1
}
afirma 'tres janelas' "$visiveis" 3
js 'global.ativa=global.display.focus_window; 1' >/dev/null
acao 'Minimizar'
afirma 'minimiza apenas a ativa' "[global.ativa.minimized,$visiveis].join()" true,2
js 'global.titulo=global.display.focus_window.get_title(); 1' >/dev/null
acao 'Fechar janela'
afirma 'fecha apenas a ativa' "[$J.length,$J.some(w=>w.get_title()===global.titulo)].join()" 2,false
js 'Main.activateWindow(global.ativa); 1' >/dev/null; sleep .7
js "$M.open(); 1" >/dev/null; sleep .5; foto menu-app
afirma 'ocultar e encerrar juntos no fim, com o nome do app' "(()=>{const n=$M._app.get_name(); const v=$M.box.get_children().filter(a=>a.visible).slice(-2); return v[0]===$M._ocultarItem&&v[1]===$M._quitItem&&[$M._ocultarItem.label.text,$M._quitItem.label.text].join()==='Ocultar '+n+',Encerrar '+n})()" true
afirma 'linhas compactas e caixa menor' "[$M._quitItem.height<=30,$M.box.get_theme_node().get_border_radius(0)].join()" true,11
js "$M._ocultarItem.activate(null); 1" >/dev/null; sleep 1
afirma 'oculta sem fechar' "[$J.length,$visiveis].join()" 2,0
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
