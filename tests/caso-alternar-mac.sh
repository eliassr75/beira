A="$EXT._alternar"; AB="$A._aberto"; S="$EXT._settings"; L="$AB._switcherList"; K='imports.gi.Clutter'
W="global.get_window_actors().map(a=>a.meta_window)"; FOCO="global.display.focus_window?.title"
js "let s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device($K.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device($K.InputDeviceType.POINTER_DEVICE); 1" >/dev/null
tecla(){ js "global.vk.notify_keyval(global.get_current_time()*1000,$K.KEY_$1,$2); 1" >/dev/null; sleep .1; }
toque(){ tecla "$1" 1; tecla "$1" 0; }
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
janela org.cros.Tres 2; sleep 2
janela org.cros.Um 1; sleep 2
P="Main.uiGroup.get_children().find(a=>a.style_class==='switcher-popup')"
tecla Super_L 1; toque Tab; sleep .6
afirma 'dois aplicativos' "[$P.constructor.name,$P._items.length].join()" AppSwitcherPopup,2
afirma 'mesma linha' "const [a,b]=$P._items.map(i=>i.get_transformed_position()); Math.abs(a[1]-b[1])<2 && a[0]<b[0]" true
toque Down; sleep .6; foto alternar-mac
afirma 'duas janelas' "$P._thumbnails._items.length" 2
toque Right; sleep .3
afirma 'escolhe outra janela' "$P._currentWindow" 1
tecla Super_L 0; sleep .5
afirma 'ativa janela' "$FOCO.startsWith('org.cros.Tres')" true
