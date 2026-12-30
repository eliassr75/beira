S="$EXT._settings"; T="$EXT._barras._topo"; B="$T._menus._botoes"
espera(){ for _ in $(seq 40); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
abrir(){ js "$B[$1].menu.open(); 1" >/dev/null; sleep .35; }
ativar(){ abrir "$1"; js "$B[$1].menu.firstMenuItem.activate(null); 1" >/dev/null; sleep .5; }
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep 1
WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m "$RAIZ/tests/app-menus.js" 2>"$SAIDA/gtk.log" &
nomes="$B.map(b=>b.accessible_name).join()"
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
tecla(){ for k in "$@"; do js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; sleep .1; done; }
