S="$EXT._settings"; D="$EXT._barras.principal.apps"; ID=org.cros.Dock.desktop
printf '[Desktop Entry]\nType=Application\nName=App Dock\nIcon=applications-graphics\nExec=env GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m %s/tests/janela.js org.cros.Dock 2\n' "$RAIZ" >"$XDG_DATA_HOME/applications/$ID"
A="imports.gi.Shell.AppSystem.get_default().lookup_app('$ID')"
I="$D._box.get_children().find(c=>c.child?.app?.get_id()==='$ID' && !c.animatingOut)?.child"
M="$I._menu"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
abrir(){ js "$I.popupMenu(); 1" >/dev/null; sleep .5; }
espera 'app de teste reconhecido' "!!$A" true
js "$S.set_strv('mac-quit-app',['<Super><Shift>q']); $S.set_string('shelf-layout','macos'); $A.activate(); 1" >/dev/null
espera 'duas janelas do mesmo app' "$A.get_windows().length" 2
janela org.cros.Outro 1; sleep 1.5
abrir; foto menu-dock
afirma 'rotulos da dock' "[$M._openWindowsHeader.label.text,$M._toggleFavoriteItem.label.text,$M._quitItem.label.text].join()" 'Janelas abertas,Manter na dock,Encerrar App Dock'
afirma 'atalho ao lado de encerrar' "$M._quitItem.get_last_child().text" 'Super+Shift+Q'
afirma 'menu lista ambas' "$M._windowSection.numMenuItems" 2
ocultar="$M._getMenuItems().filter(i=>i.label?.text==='Ocultar App Dock' && i.visible)"
afirma 'ocultar aparece uma vez' "$ocultar.length" 1
js "$ocultar[0].activate(null); 1" >/dev/null; sleep .8
afirma 'oculta apenas o app escolhido' "[$A.get_windows().filter(w=>w.minimized).length,global.display.focus_window?.title].join()" '2,org.cros.Outro 0'
abrir
afirma 'nao oferece ocultar se ja oculto' "$ocultar.length" 0
js "$M._toggleFavoriteItem.activate(null); 1" >/dev/null; sleep .9
afirma 'fixa o aplicativo' "global.settings.get_strv('favorite-apps').includes('$ID')" true
js "$I.activate(1); 1" >/dev/null; sleep .9
afirma 'restaura uma janela pelo icone' "$A.get_windows().filter(w=>!w.minimized).length" 1
abrir
afirma 'acao de desfazer favorita' "$M._toggleFavoriteItem.label.text" 'Remover da dock'
afirma 'reabrir nao duplica a acao' "$ocultar.length" 1
js "$M._quitItem.activate(null); 1" >/dev/null; sleep 1
afirma 'encerrar mantem o icone fixado' "[$A.get_windows().length,!!$I].join()" 0,true
abrir
afirma 'app fechado: sem linha divisoria sobrando' "$M.box.get_children().filter(a=>a.visible&&a.height>0).at(-1).has_style_class_name('popup-separator-menu-item')" false
js "$M._toggleFavoriteItem.activate(null); 1" >/dev/null; sleep .9
afirma 'desfixar remove o icone fechado' "!!$I" false
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
