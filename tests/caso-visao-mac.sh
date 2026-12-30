B="$EXT._barras"; X="$B._extras"; S="$EXT._settings"; LM=Main.layoutManager; U="$X[0]"
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time(),$1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),$1,0)" >/dev/null; sleep .9; }
super(){ js 'global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Super_L,1)' >/dev/null; js 'global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Super_L,0)' >/dev/null; sleep 1; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
janela org.cros.Tres 2; sleep 2
js 'global.outra=global.display.focus_window; global.outra.move_to_monitor(1-Main.layoutManager.primaryIndex); 1' >/dev/null; sleep .7
js 'Main.overview.show(); 1' >/dev/null; sleep 1.2
afirma 'miniaturas nos dois monitores' "new Set(global.get_window_actors().filter(a=>a.meta_window.title?.startsWith('org.cros.Tres') && a.meta_window._delegate?.mapped).map(a=>a.meta_window.get_monitor())).size" 2
mouse $(centro global.outra._delegate); sleep .5
afirma 'titulo da janela na segunda tela' 'global.outra._delegate.label_actor.text===global.outra.title && global.outra._delegate.label_actor.opacity===255' true
foto visao-mac
botao 1
afirma 'seleciona a janela de outro monitor' '!Main.overview.visible && global.display.focus_window===global.outra' true
js "$S.reset('shelf-layout'); 1" >/dev/null; sleep 1
afirma 'restaura o estilo' "Main.layoutManager.overviewGroup.has_style_class_name('beira-visao')" false
