S="$EXT._settings"; W="$EXT._widgets"; LER="JSON.parse($S.get_string('desktop-widgets'))"
js 'let C=imports.gi.Clutter, s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
mover(){ js "global.vp.notify_absolute_motion(global.get_current_time()*1000,$1,$2); 1" >/dev/null; sleep .25; }
botao(){ js "global.vp.notify_button(global.get_current_time()*1000,1,$1); 1" >/dev/null; sleep .2; }
tecla(){ js "let C=imports.gi.Clutter,t=global.get_current_time()*1000; global.vk.notify_keyval(t,C.KEY_$1,1); global.vk.notify_keyval(t,C.KEY_$1,0); 1" >/dev/null; sleep .35; }
afirma 'de fabrica, nenhum' "$W._cartoes.length" 0
js "$S.set_string('desktop-widgets',JSON.stringify([{tipo:'clock',x:0.05,y:0.08,tamanho:2},{tipo:'calendar',x:0.05,y:0.5,tamanho:1},{tipo:'weather',x:0.95,y:0.08,tamanho:1},{tipo:'resources',x:0.95,y:0.5,tamanho:0},{tipo:'virus',x:1}])); 1" >/dev/null; sleep 1.2
foto widgets
afirma 'quatro validos' "$W._cartoes.map(c=>c.dados.tipo).join()" clock,calendar,weather,resources
afirma 'dentro da area util' "(()=>{const a=$W._area; return $W._cartoes.every(({ator:t})=>t.x>=a.x&&t.y>=a.y&&t.x+t.width<=a.x+a.width&&t.y+t.height<=a.y+a.height)})()" true
afirma 'atras das janelas e sem cliques' "[Main.layoutManager._backgroundGroup.contains($W._camada),$W._cartoes.some(c=>c.ator.reactive)].join()" true,false
afirma 'hora e dia certos' "[$W._cartoes[0].hora.text.length>3,$W._cartoes[1].ator.get_children().flatMap(l=>l.get_children?.()??[]).filter(d=>d.has_style_class_name?.('hoje')).map(d=>Number(d.text)===new Date().getDate()).join()].join()" true,true
afirma 'sem cidade explica' "$W._cartoes[2].ceu.text" 'Escolha a cidade em Dia a dia'
afirma 'memoria medida' "$W._cartoes[3].ram.barra.value>0" true
js "$W.organizar(); 1" >/dev/null; sleep .6; foto organizar
afirma 'organizar vem para a frente' "[Main.uiGroup.contains($W._camada),$W._cartoes.every(c=>c.ator.reactive),Main.modalCount].join()" true,true,1
read -r X Y <<<"$(val "(()=>{const a=$W._cartoes[0].ator; return Math.round(a.x+a.width/2)+' '+Math.round(a.y+a.height/2)})()")"
mover "$X" "$Y"; botao 1; mover "$((X+200))" "$((Y+120))"; mover "$((X+300))" "$((Y+150))"; botao 0
afirma 'arrastar grava' "$LER[0].x>0.1&&$LER[0].y>0.15" true
V=$(val "$W._cartoes[0].ator.x"); tecla Right; afirma 'seta move' "$W._cartoes[0].ator.x-($V)" 16
tecla minus; afirma 'menos diminui' "$LER[0].tamanho" 1
tecla Delete; afirma 'delete remove' "$LER.map(w=>w.tipo).join()" calendar,weather,resources
js "$W._acrescentar('clock'); 1" >/dev/null; sleep .4; afirma 'acrescenta' "[$LER.at(-1).tipo,$W._cartoes.length].join()" clock,4
tecla Escape; afirma 'Esc conclui' "[Main.modalCount,Main.layoutManager._backgroundGroup.contains($W._camada),$W._cartoes.some(c=>c.ator.reactive)].join()" 0,true,false
js "$W.organizar(); $EXT.disable(); 1" >/dev/null; sleep .6; afirma 'desativar organizando nao trava' "Main.modalCount" 0
js "$EXT.enable(); 1" >/dev/null; sleep 1; afirma 'posicoes voltam' "$W._cartoes.length" 4
js "$S.set_string('desktop-widgets','isto nao e json'); 1" >/dev/null; sleep .4; afirma 'texto invalido vira nenhum' "$W._cartoes.length" 0
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
