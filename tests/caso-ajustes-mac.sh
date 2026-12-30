S="$EXT._settings"
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$EXT._boasVindas.abrir(); 1" >/dev/null; sleep .8; foto inicio
afirma 'boas vindas no tema' "$EXT._boasVindas._dialogo.get_parent()!==null" true
js "$EXT._boasVindas._concluir(); 1" >/dev/null; sleep .6
js "$EXT._atalhos.abrir(); 1" >/dev/null; sleep .8; foto ajuda
afirma 'ajuda no tema' "!!$EXT._atalhos._dialogo" true
js "$EXT._atalhos._dialogo.close(); 1" >/dev/null; sleep .6
js "$EXT.openPreferences(); 1" >/dev/null; sleep 4; foto ajustes
afirma 'preferencias no tema' "global.get_window_actors().some(a=>a.meta_window.title==='Beira')" true
if grep -niE 'prefs.js|Gtk-CRITICAL|Adwaita-CRITICAL|JS ERROR|Theme parser error' "$SAIDA/dbus.log" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
