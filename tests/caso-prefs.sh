S="$EXT._settings"; W="global.display.list_all_windows().find(w=>w.title==='Beira')"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
js "let C2=imports.gi.Clutter; global.vm=global.stage.context.get_backend().get_default_seat().create_virtual_device(C2.InputDeviceType.POINTER_DEVICE); 1" >/dev/null
clicar(){ js "let r=$W.get_frame_rect(), t=()=>global.get_current_time()*1000; global.vm.notify_absolute_motion(t(),r.x+r.width/2+($1)*103,r.y+r.height-26); 1" >/dev/null; sleep .2; for e in 1 0; do js "global.vm.notify_button(global.get_current_time()*1000,imports.gi.Clutter.BUTTON_PRIMARY,$e); 1" >/dev/null; sleep .08; done; }
js "$EXT.openPreferences(); 1" >/dev/null; espera 'abre' "!!$W" true; sleep 1.5; foto prefs-1
for i in 2 3 4 5 6; do clicar "$i-3.5"; sleep .9; foto prefs-$i; done
js "$EXT._abrirEm('perfis'); 1" >/dev/null; espera 'vai para a parte pedida' "$S.get_string('preferences-at')" ''; sleep 1; foto prefs-perfis
js "$EXT._abrirEm('programas'); 1" >/dev/null; espera 'e para a outra' "$S.get_string('preferences-at')" ''; sleep 1; foto prefs-programas
if grep -niE 'prefs.js|copia.js|Gtk-CRITICAL|Adwaita-CRITICAL|Unhandled' "$SAIDA/dbus.log" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros nas preferencias'; FALHAS=$((FALHAS+1)); else echo 'ok    preferencias sem erros'; fi
if grep -nE "$UUID|already disposed|JS ERROR|barlevel" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
