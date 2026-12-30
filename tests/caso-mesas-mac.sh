M="$EXT._mesas"; S="$EXT._settings"; P=Main.panel; W=global.workspace_manager; WM=org.gnome.desktop.wm.preferences
espera(){ for _ in $(seq 40); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
$G $WM workspace-names "['Antiga']"
janela org.cros.Um 1; sleep 2.5
js "$S.set_string('shelf-layout','macos'); $S.set_boolean('named-desks',true); 1" >/dev/null; sleep 1
L="$M._lista.get_children()"
J="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='org.cros.Um 0')"
js "$M._botao.menu.open(); $M._adicionar(); 1" >/dev/null; sleep .5
js "const c=$L[$M._editando]; c.text='Estudo'; c.clutter_text.activate(); 1" >/dev/null; sleep .5
foto mesas-mac
acao(){ js "$L.flatMap(l=>l.get_children()).find(b=>b.accessible_name==='$1').emit('clicked',1)" >/dev/null; sleep .5; }
acao 'Mover janela para Estudo'
espera 'move a janela' "$M._nomes[$J.get_workspace().index()]" Estudo
js "$M._botao.menu.open(); 1" >/dev/null; sleep .4
acao 'Subir Estudo'
afirma 'move a mesa com a janela' "[$M._nomes.at(-2),$J.get_workspace().index()===$W.n_workspaces-2].join()" Estudo,true
acao 'Descer Estudo'
afirma 'restaura ordem' "[$M._nomes.at(-1),$J.get_workspace().index()===$W.n_workspaces-1].join()" Estudo,true
