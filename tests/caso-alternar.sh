A="$EXT._alternar"; AB="$A._aberto"; S="$EXT._settings"; L="$AB._switcherList"; K='imports.gi.Clutter'
W="global.get_window_actors().map(a=>a.meta_window)"; FOCO="global.display.focus_window?.title"
js "let s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device($K.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device($K.InputDeviceType.POINTER_DEVICE); 1" >/dev/null
tecla(){ js "global.vk.notify_keyval(global.get_current_time()*1000,$K.KEY_$1,$2); 1" >/dev/null; sleep .1; }
toque(){ tecla "$1" 1; tecla "$1" 0; }
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .3; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
mouse 5 5; janela org.cros.Tres 3; sleep 3
for i in 0 1 2; do js "$W.find(w=>w.title==='org.cros.Tres $i').activate(global.get_current_time()); 1" >/dev/null; sleep .4; done
tecla Alt_L 1; toque Tab; sleep .5; foto alternar
afirma 'abre com uma miniatura por janela' "$L.cartoes.length" 3
afirma 'comeca na janela anterior' "$AB._items[$AB._selectedIndex].window.title" 'org.cros.Tres 1'
afirma 'centrado na tela' "let [x]=$L.get_transformed_position(); Math.abs(x+$L.width/2-960)<=1" true
toque Tab; afirma 'Tab avanca' "$AB._selectedIndex" 2
tecla Shift_L 1; toque Tab; tecla Shift_L 0; afirma 'Shift+Tab volta' "$AB._selectedIndex" 1
toque Right; afirma 'seta anda' "$AB._selectedIndex" 2
tecla Alt_L 0; sleep .5; afirma 'soltar Alt ativa a escolhida' "[$FOCO,!!$AB,Main.modalCount].join()" 'org.cros.Tres 0,false,0'
tecla Alt_L 1; toque Tab; tecla Alt_L 0; sleep .5; afirma 'toque rapido alterna' "$FOCO" 'org.cros.Tres 2'
tecla Alt_L 1; toque Tab; sleep .3; toque Escape; tecla Alt_L 0; sleep .4; afirma 'Esc cancela' "[$FOCO,!!$AB].join()" 'org.cros.Tres 2,false'
js "$W.find(w=>w.title==='org.cros.Tres 1').minimize(); 1" >/dev/null; sleep .6
tecla Alt_L 1; toque Tab; sleep .8; mouse $(centro "$L.cartoes.find(c=>c.window.title==='org.cros.Tres 1')"); foto alternar-minimizada
afirma 'mouse escolhe' "$AB._items[$AB._selectedIndex].window.title" 'org.cros.Tres 1'
js "global.vp.notify_button(global.get_current_time(),1,1); 1" >/dev/null; js "global.vp.notify_button(global.get_current_time(),1,0); 1" >/dev/null; sleep .5; tecla Alt_L 0; sleep .3
afirma 'clicar abre a minimizada' "[$FOCO,$W.find(w=>w.title==='org.cros.Tres 1').minimized].join()" 'org.cros.Tres 1,false'
mouse 5 5; tecla Alt_L 1; toque Tab; sleep .3; toque w; sleep .8
afirma 'W fecha sem sair' "[!!$AB,$L.cartoes.length,$AB._selectedIndex<2].join()" true,2,true
tecla Alt_L 0; sleep .5
janela org.cros.Muitas 14; sleep 5; tecla Alt_L 1; toque Tab; sleep .5; foto alternar-muitas
afirma 'muitas cabem na tela' "let [x,y]=$L.get_transformed_position(); [$L.cartoes.length,x>=0,y>=0,x+$L.width<=1920,y+$L.height<=1080].join()" 16,true,true,true,true
toque Down; afirma 'seta para baixo muda de linha' "$AB._selectedIndex===1+$L.colunas" true
js "Main.extensionManager.disableExtension('$UUID'); 1" >/dev/null; sleep 1; tecla Alt_L 0; sleep .3
afirma 'desativar com ele aberto limpa tudo' "[Main.modalCount,Main.uiGroup.get_children().filter(a=>a.style_class==='switcher-popup').length].join()" 0,0
js "global.orig=0; let P=imports.gi.GObject; let f=Main.uiGroup.connect('child-added',(_g,c)=>{if(c.style_class==='switcher-popup') global.orig=c.constructor.name;}); 1" >/dev/null
tecla Alt_L 1; toque Tab; sleep .3; afirma 'sem a extensao volta o do GNOME' "global.orig" WindowSwitcherPopup; tecla Alt_L 0
js "Main.extensionManager.enableExtension('$UUID'); 1" >/dev/null; sleep 2; js "$S.set_boolean('window-switcher',false); 1" >/dev/null
tecla Alt_L 1; toque Tab; sleep .3; afirma 'opcao desligada usa o do GNOME' "[!!$AB,global.orig].join()" false,WindowSwitcherPopup; tecla Alt_L 0
if grep -nE "$UUID|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
