S="$EXT._settings"
$G org.gnome.desktop.wm.keybindings close "['<Super>F8']"
js "$S.set_strv('mac-hide-app',['<Super><Shift>h']); $S.set_strv('mac-quit-app',['<Super><Shift>q']); $S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
janela org.cros.Teclas 3; sleep 2
J="global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith('org.cros.Teclas '))"
js 'const C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.tc=(k,p)=>global.vk.notify_keyval(global.get_current_time(),C["KEY_"+k],p); 1' >/dev/null
atalho(){ js "let ks=['Super_L',$1]; for(let k of ks) global.tc(k,1); for(let k of ks.reverse()) global.tc(k,0); 1" >/dev/null; sleep 1; }
atalho "'F8'"
afirma 'fechar personalizado so fecha uma janela' "$J.length" 2
atalho "'Shift_L','h'"
afirma 'ocultar mantem duas janelas' "[$J.length,$J.every(w=>w.minimized)].join()" 2,true
js "Main.activateWindow($J[0]); 1" >/dev/null; sleep .7
atalho "'Shift_L','q'"
afirma 'encerrar solicita fechar todas' "$J.length" 0
js "$S.set_string('shelf-layout','chromeos'); 1" >/dev/null; sleep .8
afirma 'conserva tecla personalizada' "new imports.gi.Gio.Settings({schema_id:'org.gnome.desktop.wm.keybindings'}).get_strv('close').join()" '<Super>F8'
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
