S="$EXT._settings"; D="$EXT._barras.principal.barra.pilha"
pasta="$XDG_DATA_HOME/baixados"; mkdir -p "$pasta"
echo 'Texto da Beira' >"$pasta/teste.txt"
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$D.pasta='$pasta'; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.KEYBOARD_DEVICE); 1" >/dev/null
tecla(){ js "for (const v of [1,0]) global.vk.notify_keyval(global.get_current_time()*1000,imports.gi.Clutter.KEY_$1,v); 1" >/dev/null; sleep .6; }
testar(){
    js "$D.menu.open(); 1" >/dev/null; sleep .6
    js "$D.grade.get_children().flatMap(l=>l.get_children()).find(i=>i.accessible_name==='teste.$1').grab_key_focus(); 1" >/dev/null
    tecla space
    afirma "fecha pilha $1" "$D.menu.isOpen" false
}
SUSHI=${SUSHI:-/usr/libexec/org.gnome.NautilusPreviewer}
if [ -x "$SUSHI" ]; then
    WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland "$SUSHI" >"$SAIDA/sushi.log" 2>&1 & PID_SUSHI=$!
    python3 - "$pasta" <<'PY'
from PIL import Image
import sys
im=Image.new('RGB',(480,320),'#328abc')
for ext in ['png','pdf']:
    im.save(sys.argv[1]+'/teste.'+ext)
PY
    gst-launch-1.0 -q videotestsrc num-buffers=180 ! video/x-raw,width=320,height=240 ! theoraenc ! oggmux ! filesink location="$pasta/teste.ogv"
    for tipo in txt png pdf ogv; do
        testar "$tipo"; sleep 1; foto "previa-$tipo"
        afirma "abre $tipo" "global.display.focus_window?.get_pid()===$PID_SUSHI" true
        tecla Escape
        afirma "fecha $tipo" "global.display.focus_window?.get_pid()===$PID_SUSHI" false
    done
    kill "$PID_SUSHI" 2>/dev/null || true
else
    testar txt
    afirma 'avisa quando falta o visualizador' "Main.messageTray.getSources().some(s=>s.notifications.some(n=>n.title==='Prévia indisponível'))" true
fi
