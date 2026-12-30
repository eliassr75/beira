BOX='Main.layoutManager.panelBox'; P='Main.panel'
AREA='let w=Main.layoutManager.getWorkAreaForMonitor(0); [w.x,w.y,w.width,w.height].join()'
APPS="$EXT._barras.principal.apps"; ITENS="$APPS._box.get_children().filter(c=>c.child?.app)"
afirma 'favoritos em ordem, inexistente ignorado' "$ITENS.map(c=>c.child.app.get_id()).join()" org.gnome.Nautilus.desktop,org.gnome.Settings.desktop
janela org.cros.Um 1; sleep 3
UM="$ITENS.find(c=>c.child.app.get_windows().some(w=>w.title.startsWith('org.cros.Um')))"
afirma 'app aberto aparece' "!!($UM)" true
afirma 'app focado marcado' "$UM.child.has_style_class_name('focado')" true
js "$UM.child.activate(1)" >/dev/null; sleep 1
afirma 'clique minimiza' "$UM.child.app.get_windows()[0].minimized" true
js "$UM.child.activate(1)" >/dev/null; sleep 1
afirma 'clique restaura' "[$UM.child.app.get_windows()[0].minimized,global.display.focus_window?.title].join()" 'false,org.cros.Um 0'
janela org.cros.Tres 3; sleep 3
TRES="$ITENS.find(c=>c.child.app.get_windows().some(w=>w.title.startsWith('org.cros.Tres')))"
VISTAS=""; for _ in 1 2 3; do VISTAS="$VISTAS$(val 'global.display.focus_window?.title')\n"; js "$TRES.child.activate(1)" >/dev/null; sleep .7; done
[ "$(printf "$VISTAS" | sort -u | wc -l)" = 3 ] && echo 'ok    cliques percorrem as 3 janelas' || { echo "FALHA cliques percorrem as 3 janelas: $VISTAS"; FALHAS=$((FALHAS+1)); }
js "$UM.child.popupMenu()" >/dev/null; sleep .6; foto menu-app
afirma 'menu do app acima da barra' "let m=$UM.child._menu; let [,y]=m.actor.get_transformed_position(); m.isOpen && y+m.actor.height<=1040" true
afirma 'menu ChromeOS preservado' "$UM.child._menu._getMenuItems().some(i=>i.label?.text?.startsWith('Ocultar '))" false
js "global.menuTemporario=$UM.child._menu.actor; $UM.child.app.request_quit(); 1" >/dev/null; sleep 1
afirma 'fechar app sem desktop remove menu aberto' "[!!($UM),Main.uiGroup.get_children().includes(global.menuTemporario),Main.modalCount].join()" false,false,0
if grep -nE "$UUID|ensure_style|JS ERROR|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
