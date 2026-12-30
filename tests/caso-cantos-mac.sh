K="$EXT._cantos"; S="$EXT._settings"; W='global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith("org.cros"))'; MIN="$W.map(w=>w.minimized).sort().join()"
js 'global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
# empurra(x inicial, y inicial, dx, dy)
empurra(){ js "global.vp.notify_absolute_motion(0,$1,$2); 1" >/dev/null; sleep .2; for _ in $(seq "${5:-5}"); do js "global.vp.notify_relative_motion(imports.gi.GLib.get_monotonic_time(),$3,$4); 1" >/dev/null; done; sleep 1.2; js "global.vp.notify_absolute_motion(0,900,500); 1" >/dev/null; sleep .3; }
sup_esq(){ empurra 20 15 -40 -40; }; sup_dir(){ empurra 1900 15 40 -40; }; inf_dir(){ empurra 1900 1065 40 40; }; inf_esq(){ empurra 20 1065 -40 40; }
gsettings set org.gnome.desktop.interface enable-hot-corners false
js "$S.set_string('shelf-layout','macos'); $S.set_boolean('snap-layouts',true); 1" >/dev/null; sleep 1
janela org.cros.Um 1; sleep 2
# O ponteiro nasce em 0,0, em cima das barreiras do canto: o primeiro salto parava numa delas.
js 'global.vp.notify_absolute_motion(0,900,500); 1' >/dev/null; sleep .3
js "$S.set_enum('corner-top-left',1); $S.set_enum('corner-top-right',1); $S.set_enum('corner-bottom-right',2); $S.set_enum('corner-bottom-left',3); 1" >/dev/null; sleep .5
sup_dir; afirma 'canto superior direito abre' 'Main.overview.visible' true
sup_esq; afirma 'esquerdo fecha' 'Main.overview.visible' false
inf_dir; afirma 'mostra mesa' "$MIN" true
inf_dir; afirma 'restaura janela' "$MIN" false
inf_esq; afirma 'abre grade' "$EXT._barras.principal.launcher.painel.menu.isOpen" true
js "$EXT._barras.principal.launcher.painel.menu.close(); 1" >/dev/null; sleep .5
js "global.vp.notify_absolute_motion(0,700,500); global.vp.notify_button(0,1,1); 1" >/dev/null; inf_dir; js "global.vp.notify_button(0,1,0); 1" >/dev/null; sleep .4
afirma 'arrastar ate a borda nao mostra mesa' "$MIN" false
js "$S.set_enum('corner-top-right',0); 1" >/dev/null; sleep .3
afirma 'barreira do painel volta' '!!Main.layoutManager._rightPanelBarrier' true
# Depois de empurrar o canto, o mouse sai dele logo.
js "$S.set_enum('corner-top-left',0); $S.set_enum('corner-top-left',2); 1" >/dev/null; sleep .3
sai(){ js "global.vp.notify_absolute_motion(0,20,15); 1" >/dev/null; sleep .2; for _ in 1 2 3; do js "global.vp.notify_relative_motion(imports.gi.GLib.get_monotonic_time(),-20,-20); 1" >/dev/null; done; sleep .3
for _ in 1 2 3 4 5; do js "global.vp.notify_relative_motion(imports.gi.GLib.get_monotonic_time(),10,10); 1" >/dev/null; done; sleep .3; val 'global.get_pointer().slice(0,2).join()'; }
P=$(sai); echo "saida do canto: $P"; [ "${P%,*}" -ge 30 ] && [ "${P#*,}" -ge 30 ] && echo 'ok    o mouse sai do canto sem prender' || { echo 'FALHA o mouse fica preso no canto'; FALHAS=$((FALHAS+1)); }
