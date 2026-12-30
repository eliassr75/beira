S="$EXT._settings"; P="$EXT._barras.principal.launcher.painel"
K=org.gnome.desktop.wm.keybindings
$G org.gnome.desktop.input-sources sources "[('xkb','us'),('xkb','br')]"
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep 1
js 'let C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
tecla(){
    js "let C=imports.gi.Clutter; for (let [k,v] of [[C.KEY_Super_L,1],[C.KEY_$1,1],[C.KEY_$1,0],[C.KEY_Super_L,0]]) global.vk.notify_keyval(global.get_current_time()*1000,k,v); 1" >/dev/null
    sleep .8
}
F="Main.panel.statusArea.keyboard._inputSourceManager"
afirma 'duas fontes' "$F._mruSources.length" 2
antes=$(val "$F.currentSource.id")
tecla space
afirma 'alterna o idioma sem abrir a busca' "[$F.currentSource.id!=='$antes',$P.menu.isOpen].join()" true,false
$G "$K" switch-input-source "['<Super>F8']"; sleep .6
tecla F8
afirma 'atalho personalizado' "[$F.currentSource.id==='$antes',$P.menu.isOpen].join()" true,false
js "$S.set_string('shelf-layout','chromeos')" >/dev/null; sleep .8
afirma 'preserva atalho' "$EXT._settings && new imports.gi.Gio.Settings({schema_id:'$K'}).get_strv('switch-input-source').join()" '<Super>F8'
