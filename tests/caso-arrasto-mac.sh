S="$EXT._settings"; B="$EXT._barras"; D="$B.principal.barra"; P="$B.principal.launcher.painel"
js 'let C=imports.gi.Clutter, s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
mover(){ js "global.vp.notify_absolute_motion(global.get_current_time()*1000,$1,$2); 1" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time()*1000,1,$1); 1" >/dev/null; sleep .2; }
centro(){ val "let i=$1; let [x,y]=i.get_transformed_position(); [Math.round(x+i.width*i.scale_x/2),Math.round(y+i.height/2)].join(' ')"; }
mkdir -p "$XDG_DATA_HOME/baixados"
echo beira >"$XDG_DATA_HOME/baixados/teste.txt"
js "$S.set_string('dock-position','${POSICAO:-bottom}'); $S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$D.pilha.pasta='$XDG_DATA_HOME/baixados'; 1" >/dev/null
$G org.gnome.shell favorite-apps "['org.cros.Um.desktop','org.cros.Dois.desktop','org.cros.Leitor.desktop']"
js "$S.set_boolean('dock-power-save',true); 1" >/dev/null; sleep 1
I="$B.principal.apps._box.get_children().map(i=>i.child).filter(i=>i?.app)"
F="global.settings.get_strv('favorite-apps').map(id=>id.split('.')[2]).join()"
arrastar(){
    mover $(centro "$1"); botao 1; mover 960 820; mover $(centro "$2"); sleep .4; botao 0; sleep 1
}
js "$D.pilha.menu.open(); 1" >/dev/null; sleep .7
arrastar "$D.pilha.grade.get_first_child().get_first_child()" "$I[2]"
if grep -Fxq "$XDG_DATA_HOME/baixados/teste.txt" "$XDG_DATA_HOME/recebido"; then echo 'ok    leitor recebeu arquivo'; else echo 'FALHA destino'; FALHAS=$((FALHAS+1)); fi
arrastar "$I[1]" "$D._lixeira"
afirma 'remove so o favorito' "$F" Um,Leitor
janela org.cros.Dois 1; sleep 2
arrastar "$I[2]" "$I[0]"
afirma 'fixa app aberto' "$F" Dois,Um,Leitor
arrastar "$I[2]" "$I[0]"
afirma 'reordena favoritos' "$F" Leitor,Dois,Um
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -6 | grep .; then FALHAS=$((FALHAS+1)); fi
