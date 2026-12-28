P='Main.panel.statusArea'; S="$EXT._settings"; TO="$P['chromeos-tote']"; HI="$P['chromeos-historico']"
js "$S.set_boolean('clipboard-history',true); global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.POINTER_DEVICE); global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.KEYBOARD_DEVICE); 1" >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time(),$1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),$1,0)" >/dev/null; sleep .7; }
tecla(){ js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,0)" >/dev/null; sleep .6; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
AB="[$HI,$TO,$P.dateMenu,$P.quickSettings].map(b=>+b.menu.isOpen).join('')"
gjs -m "$RAIZ/tests/indicador.js" um >/dev/null 2>&1 & I1=$!
gjs -m "$RAIZ/tests/indicador.js" dois >/dev/null 2>&1 & I2=$!
LARG="Main.panel._rightBox.get_children().filter(c=>c.visible&&c.width>0&&![$P.dateMenu.container,$P.quickSettings.container].includes(c)).map(c=>c.width).join()"
for _ in $(seq 60); do [ "$(val "$LARG.split(',').length")" = 4 ] && break; sleep .5; done; sleep .5
mouse 600 300; foto menus
afirma 'mesmo espaco em todos os icones da barra' "$LARG" 34,34,34,34
BAND="Main.panel._rightBox.get_children().filter(c=>c.child?.style?.includes('hpadding')).map(c=>c.child._natHPadding).join()"
afirma 'inclusive quando o estilo do icone muda' "Main.panel._rightBox.get_children().filter(c=>c.child?.style?.includes('hpadding')).forEach(c=>{c.child.add_style_class_name('x'); c.child.get_theme_node()}); $BAND" 7,7
js "$EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar devolve a folga da bandeja' "$BAND" 10,10
js "$EXT.enable(); 1" >/dev/null; for _ in $(seq 40); do [ "$(val "$LARG.split(',').length")" = 4 ] && break; sleep .2; done
afirma 'e ativar aperta de novo' "$LARG" 34,34,34,34; mouse 600 300
mouse $(centro "$TO"); botao 1; afirma 'clique abre' "$AB" 0100
mouse $(centro "$P.dateMenu"); sleep .4; afirma 'passar o mouse nao troca de menu' "$AB" 0100
mouse $(centro "$HI"); afirma 'nem voltando por outro icone' "$AB" 0100
botao 1; afirma 'um clique troca de menu' "$AB" 1000
mouse $(centro "$P.quickSettings"); botao 1; afirma 'troca tambem para o status' "$AB" 0001
mouse $(centro "$P.dateMenu"); botao 1; afirma 'e para a data' "$AB" 0010
botao 1; afirma 'clicar no mesmo fecha' "$AB" 0000
botao 1; mouse 600 300; botao 1; afirma 'clicar fora fecha' "$AB" 0000
js "$TO.menu.open()" >/dev/null; sleep .5; js "$TO.menu.actor.grab_key_focus()" >/dev/null; tecla Right; afirma 'setas do teclado ainda trocam' "$AB" 0010
tecla Escape; afirma 'Esc fecha' "[$AB,Main.modalCount].join()" 0000,0
js "$S.set_boolean('tote',false); $S.set_boolean('tote',true)" >/dev/null; sleep .5
mouse $(centro "$P.dateMenu"); botao 1; mouse $(centro "$TO"); botao 1; afirma 'vale para botao criado depois' "$AB" 0100
mouse 600 300; botao 1
js "$EXT.disable(); 1" >/dev/null; sleep .8
mouse $(centro "$P.dateMenu"); botao 1; mouse $(centro "$P.quickSettings"); sleep .6
afirma 'desativar devolve o padrao do GNOME' "[$P.dateMenu.menu.isOpen,$P.quickSettings.menu.isOpen].join()" false,true
js "$P.quickSettings.menu.close(); $EXT.enable(); 1" >/dev/null; sleep .8
kill $I1 $I2
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
