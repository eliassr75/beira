S="$EXT._settings"; D="$EXT._barras.principal.barra"; A="$D._pastas"
tema(){ js "$S.set_string('shelf-layout','$1')" >/dev/null; sleep 1; }
tema macos
afirma 'sem atalhos esconde botao' "$A.visible" false
mkdir -p "$SAIDA/Meus arquivos"
echo preservado >"$SAIDA/Meus arquivos/teste.txt"
js "let G=imports.gi.Gio; global.pastasTeste=G.DBusExportedObject.wrapJSObject(\`<node><interface name='org.freedesktop.FileManager1'><method name='ShowFolders'><arg direction='in' type='as'/><arg direction='in' type='s'/></method></interface></node>\`,{ShowFolders(uris){global.abriuPasta=uris[0]}}); global.pastasTeste.export(G.DBus.session,'/org/freedesktop/FileManager1'); G.bus_own_name(G.BusType.SESSION,'org.freedesktop.FileManager1',0,null,null,null)" >/dev/null
js "$S.set_strv('dock-folders',['$SAIDA/Meus arquivos','$SAIDA/Meus arquivos','relativo'])" >/dev/null; sleep .5
afirma 'pasta ao lado de Downloads' "[$A.visible,$A.child.icon_size].join()" true,46
tema chromeos; tema macos
afirma 'atalho persiste' "$A.visible" true
js "$A.emit('clicked',1)" >/dev/null; sleep .4; foto pastas
M="Main.uiGroup.get_children().find(a=>a.visible && a._delegate?.sourceActor===$A)?._delegate"
afirma 'ignora repetidas e caminhos relativos' "$M.numMenuItems" 1
afirma 'nome curto sem diretorio pessoal' "$M.firstMenuItem.label.text" 'Meus arquivos'
js "$M.firstMenuItem.activate(null); 1" >/dev/null; sleep .5
afirma 'abre a pasta correta' "global.abriuPasta" "file://$SAIDA/Meus%20arquivos"
js "global.abriuPasta=null; $D.pilha.pasta='$SAIDA/Meus arquivos'; $D.pilha.menu.open(); 1" >/dev/null; sleep .5
js "$D.pilha.menu.firstMenuItem.activate(null); 1" >/dev/null; sleep .4
afirma 'abrir pasta de Downloads' "global.abriuPasta" "file://$SAIDA/Meus%20arquivos"
js "$D._lixeira.emit('clicked',1); 1" >/dev/null; sleep .4
afirma 'abre o local da lixeira' "global.abriuPasta" "trash:///"
js "$S.set_strv('dock-folders',['$SAIDA/Meus arquivos','$SAIDA/outra/Meus arquivos']); $A.emit('clicked',1); 1" >/dev/null; sleep .4
afirma 'distingue nomes iguais' "$M._getMenuItems().map(i=>i.label.text).join()" "$SAIDA/Meus arquivos,$SAIDA/outra/Meus arquivos"
js "$M.close(false); 1" >/dev/null
js "$EXT.openPreferences(); 1" >/dev/null; sleep 2
js "$S.reset('dock-folders')" >/dev/null; sleep .4
afirma 'remove ultimo atalho' "$A.visible" false
# Exercita o seletor GTK local sem chamar o portal da sessão pessoal.
p="$XDG_DATA_HOME/gnome-shell/extensions/$UUID"
if GI_TYPELIB_PATH=/usr/lib/gnome-shell/girepository-1.0 LD_LIBRARY_PATH=/usr/lib/gnome-shell \
    WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GDK_DEBUG=no-portals GSK_RENDERER=cairo \
    GSETTINGS_BACKEND=memory GSETTINGS_SCHEMA_DIR="$p/schemas" \
    gjs -m "$RAIZ/tests/seletor-pastas.js" "$p" "$SAIDA/Meus arquivos"; then
    echo 'ok    seletor GTK adiciona, cancela, ignora duplicata e remove'
else
    echo 'FALHA seletor GTK'
    FALHAS=$((FALHAS+1))
fi
if ! grep -qx preservado "$SAIDA/Meus arquivos/teste.txt"; then echo 'FALHA arquivo removido'; FALHAS=$((FALHAS+1)); fi
tema chromeos
if grep -nE "$UUID|already disposed|JS ERROR|prefs.js|Gtk-CRITICAL|Adwaita-CRITICAL" "$SAIDA/shell.log" "$SAIDA/dbus.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
