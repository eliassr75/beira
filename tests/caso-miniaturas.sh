S="$EXT._settings"; B="$EXT._barras"; W=global.workspace_manager
$G org.gnome.mutter dynamic-workspaces false
$G org.gnome.mutter workspaces-only-on-primary false
$G org.gnome.desktop.wm.preferences num-workspaces 2
js "$S.set_string('dock-position','${POSICAO:-bottom}'); $S.set_string('shelf-layout','macos'); $S.set_boolean('all-monitors',true); 1" >/dev/null; sleep 1
janela org.cros.Mini 3; sleep 2
js "global.mini=global.get_window_actors().map(a=>a.meta_window).filter(w=>w.get_title()?.startsWith('org.cros.Mini ')).sort((a,b)=>a.title.localeCompare(b.title)); global.mini[1].move_to_monitor($B._extras[0].monitor); global.mini[2].change_workspace_by_index(1,false); 1" >/dev/null; sleep .8
js 'for (const w of global.mini) w.minimize(); 1' >/dev/null; sleep 1
lista="$B.todas.map(b=>b.barra._miniaturas.get_children().map(c=>c.accessible_name).sort().join()).join('|')"
afirma 'mesa inicial separa por monitor' "$lista" 'org.cros.Mini 0|org.cros.Mini 1'
js "$W.get_workspace_by_index(1).activate(global.get_current_time()); 1" >/dev/null; sleep 1
afirma 'segunda mesa mostra a terceira janela' "$lista" 'org.cros.Mini 2|'
js 'global.mini[2].change_workspace_by_index(0,false); 1' >/dev/null; sleep .7
afirma 'mover uma minimizada limpa a mesa anterior' "$lista" '|'
js 'global.mini[2].change_workspace_by_index(1,false); 1' >/dev/null; sleep .7
afirma 'recebe uma minimizada sem trocar de mesa' "$lista" 'org.cros.Mini 2|'
js 'global.mini[2].change_workspace_by_index(0,false); 1' >/dev/null; sleep .5
js "$W.get_workspace_by_index(0).activate(global.get_current_time()); 1" >/dev/null; sleep 1
afirma 'mesa de destino recebe a janela' "$lista" 'org.cros.Mini 0,org.cros.Mini 2|org.cros.Mini 1'
js "$S.set_boolean('all-monitors',false)" >/dev/null; sleep .8
afirma 'dock unica reune os monitores' "$lista" 'org.cros.Mini 0,org.cros.Mini 1,org.cros.Mini 2'
js "$S.set_boolean('all-monitors',true)" >/dev/null; sleep .8
js "$B._extras[0].barra._miniaturas.get_first_child()?.emit('clicked',1); 1" >/dev/null; sleep .8
afirma 'restaura apenas a janela do segundo monitor' "global.mini.map(w=>w.minimized).join()" true,false,true
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
