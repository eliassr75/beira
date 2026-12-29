N="$EXT._tarefas"; S="$EXT._settings"; K='imports.gi.Clutter'; D=Main.panel.statusArea.dateMenu
js "global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device($K.InputDeviceType.KEYBOARD_DEVICE); 1" >/dev/null
toque(){ for k in "$@"; do for e in 1 0; do js "global.vk.notify_keyval(global.get_current_time()*1000,$K.KEY_$k,$e); 1" >/dev/null; sleep .05; done; done; }
T="$S.get_value('task-items').deepUnpack().map(t=>(t[0]?'x':'-')+t[1]).join('|')"; L="$N._lista.get_children()"
afirma 'vem desligada' "!!$N._secao" false
js "$S.set_boolean('task-list',true); $D.menu.open(); 1" >/dev/null; sleep .8
afirma 'fica logo abaixo dos compromissos' "let c=$N._secao.get_parent().get_children(); c.indexOf($N._secao)-c.indexOf($D._eventsItem)" 1
js "$N._campo.grab_key_focus(); 1" >/dev/null; toque p a o Return; toque l e i t e Return; sleep .3
afirma 'escreve e Enter adiciona' "$T" '-pao|-leite'; afirma 'pronta para a proxima' "[$N._campo.text,$N._campo.contains(global.stage.key_focus),$D.menu.isOpen].join()" ,true,true
toque space Return; afirma 'vazia nao entra' "$L.length" 2
js "$N._campo.text=''; $L[0].get_child_at_index(0).grab_key_focus(); 1" >/dev/null; toque space; sleep .3
afirma 'marca pelo teclado e o foco fica na linha' "[$T,$L[0].contains(global.stage.key_focus),$N._limpar.visible].join()" 'xpao|-leite,true,true'
js "$S.set_value('task-items',new imports.gi.GLib.Variant('a(bsx)',[[true,'Comprar pão',0],[false,'Levar o carro na revisão e perguntar o preço dos pneus novos antes de fechar',0],[false,'Regar as plantas',0]])); 1" >/dev/null; sleep .5; foto tarefas
afirma 'texto longo quebra a linha, sem alargar o menu' "[$L[1].height>$L[2].height,$N._secao.width<=$D._eventsItem.width].join()" true,true
afirma 'as linhas comecam alinhadas' "new Set($L.map(l=>Math.round(l.get_child_at_index(0).child.get_first_child().get_transformed_position()[0]))).size" 1
js "$L[2].get_last_child().emit('clicked',1); 1" >/dev/null; sleep .2; afirma 'apaga so a escolhida' "$L.length" 2
js "$N._limpar.emit('clicked',1); 1" >/dev/null; sleep .2; afirma 'limpar tira so as feitas' "[$L.length,$N._limpar.visible,$T.startsWith('-Levar')].join()" 1,false,true
js "$D.menu.close(); $EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'as tarefas continuam depois de reiniciar' "$L.length" 1
js "$S.set_boolean('task-list',false); 1" >/dev/null; sleep .3; afirma 'desligar tira a lista e guarda as tarefas' "[!!$N._secao,$T.length>0].join()" false,true
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
