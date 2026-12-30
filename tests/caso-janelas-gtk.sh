mkdir -p "$XDG_CONFIG_HOME"/gtk-{3,4}.0
for v in 3 4; do printf '/* pessoal */' >"$XDG_CONFIG_HOME/gtk-$v.0/gtk.css"; done
$G org.gnome.desktop.wm.preferences button-layout ':close'
"$RAIZ/janelas.py" aplicar && "$RAIZ/janelas.py" aplicar || FALHAS=$((FALHAS+1))
afirma 'botoes na esquerda' "new imports.gi.Gio.Settings({schema_id:'org.gnome.desktop.wm.preferences'}).get_string('button-layout')" 'close,minimize,maximize:'
for v in 3 4 adw; do
    WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo python3 "$RAIZ/tests/janela-gtk.py" "$v" >"$SAIDA/gtk-$v.log" 2>&1 & pid=$!
    sleep 2
    afirma "janela $v" "global.display.focus_window?.title" "Beira GTK $v"
    js "let C=imports.gi.Clutter; global.gtkpt??=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.gtkpt.notify_absolute_motion(global.get_current_time()*1000,100,100); 1" >/dev/null; sleep .4
    foto "gtk-$v"
    js "let r=global.display.focus_window.get_frame_rect(); global.gtkpt.notify_absolute_motion(global.get_current_time()*1000,r.x+23,r.y+25); 1" >/dev/null; sleep .4; foto "hover-$v"
    kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null
done
"$RAIZ/janelas.py" desfazer || FALHAS=$((FALHAS+1))
afirma 'restaura layout' "new imports.gi.Gio.Settings({schema_id:'org.gnome.desktop.wm.preferences'}).get_string('button-layout')" ':close'
for v in 3 4; do
    if cmp -s "$XDG_CONFIG_HOME/gtk-$v.0/gtk.css" <(printf '/* pessoal */'); then echo "ok    CSS original $v"; else echo "FALHA CSS $v"; FALHAS=$((FALHAS+1)); fi
done
if grep -Ei 'parser|CRITICAL|Traceback' "$SAIDA"/gtk-*.log |head -6 |grep .; then FALHAS=$((FALHAS+1)); fi
