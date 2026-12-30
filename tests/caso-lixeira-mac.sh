S="$EXT._settings"; B="$EXT._barras"; D="$B.principal.barra"; P="$B.principal.launcher.painel"
js 'let C=imports.gi.Clutter, s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
mover(){ js "global.vp.notify_absolute_motion(global.get_current_time()*1000,$1,$2); 1" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time()*1000,1,$1); 1" >/dev/null; sleep .2; }
centro(){ val "let i=$1; let [x,y]=i.get_transformed_position(); [Math.round(x+i.width*i.scale_x/2),Math.round(y+i.height/2)].join(' ')"; }
mkdir -p "$XDG_DATA_HOME/baixados"
echo beira >"$XDG_DATA_HOME/baixados/teste.txt"
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$D.pilha.pasta='$XDG_DATA_HOME/baixados'; 1" >/dev/null
arrastar(){
    js "$D.pilha.menu.open(); 1" >/dev/null; sleep .6
    mover $(centro "$D.pilha.grade.get_first_child().get_first_child()")
    botao 1; mover 960 780; mover $(centro "$D._lixeira"); botao 0; sleep .6
    afirma 'soltar pede confirmacao' "!!$D._dialogoLixeira" true
}
arrastar; foto lixeira
js "for(let p of [1,0]) global.vk.notify_keyval(global.get_current_time()*1000,imports.gi.Clutter.KEY_Escape,p); 1" >/dev/null; sleep .5
afirma 'cancelar conserva arquivo' "!$D._dialogoLixeira && imports.gi.GLib.file_test('$XDG_DATA_HOME/baixados/teste.txt',imports.gi.GLib.FileTest.EXISTS)" true
arrastar
js "$D._dialogoLixeira.buttonLayout.get_last_child().emit('clicked',1); 1" >/dev/null; sleep .8
if [ ! -f "$XDG_DATA_HOME/baixados/teste.txt" ] && grep -qx beira "$XDG_DATA_HOME/Trash/files/teste.txt"; then
    echo 'ok    arquivo recuperavel na lixeira'
else echo 'FALHA destino'; FALHAS=$((FALHAS+1)); fi
if dbus-run-session -- gio trash --restore trash:///teste.txt && grep -qx beira "$XDG_DATA_HOME/baixados/teste.txt"; then
    echo 'ok    restaurar devolve o arquivo original'
else echo 'FALHA restaurar'; FALHAS=$((FALHAS+1)); fi
arrastar
mv "$XDG_DATA_HOME/baixados/teste.txt" "$XDG_DATA_HOME/original"
echo substituto >"$XDG_DATA_HOME/baixados/teste.txt"
js "$D._dialogoLixeira.buttonLayout.get_last_child().emit('clicked',1); 1" >/dev/null; sleep .8
afirma 'recusa arquivo trocado' "Main.messageTray.getSources().some(s=>s.notifications.some(n=>n.title==='Não foi possível concluir'))" true
if ! grep -qx substituto "$XDG_DATA_HOME/baixados/teste.txt"; then echo 'FALHA substituto'; FALHAS=$((FALHAS+1)); fi
js "for (const s of Main.messageTray.getSources()) for (const n of [...s.notifications]) if (['Não foi possível concluir','Lixeira'].includes(n.title)) n.destroy(); 1" >/dev/null; sleep .6
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
