S="$EXT._settings"; D="$EXT._barras.principal.barra"; A="$EXT._barras.principal.apps"
for n in $(seq 35); do
    printf '[Desktop Entry]\nType=Application\nName=Teste %02d\nIcon=org.gnome.Calculator\nExec=/usr/bin/true\n' "$n" >"$XDG_DATA_HOME/applications/org.cros.Teste$n.desktop"
done
ids="Array.from({length:32},(_,i)=>'org.cros.Teste'+(i+1)+'.desktop')"
for _ in $(seq 80); do [ "$(val "$ids.every(id=>imports.gi.Shell.AppSystem.get_default().lookup_app(id))")" = true ] && break; sleep .15; done
js "$S.set_int('dock-icon-size',64); $S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$S.set_int('dock-icon-size',46); 1" >/dev/null
AREA="let a=Main.layoutManager.getWorkAreaForMonitor(0); [a.x,a.y,a.width,a.height].join()"
js 'let C=imports.gi.Clutter, s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
mover(){ js "global.vp.notify_absolute_motion(global.get_current_time()*1000,$1,$2); 1" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time()*1000,1,$1); 1" >/dev/null; sleep .2; }
centro(){ val "let i=$1; let [x,y]=i.get_transformed_position(); [Math.round(x+i.width*i.scale_x/2),Math.round(y+i.height/2)].join(' ')"; }
for lado in left right; do
    js "$S.set_string('dock-position','$lado'); 1" >/dev/null; sleep 1.2
    x=74; [ "$lado" = right ] && x=0
    afirma "reserva $lado" "$AREA" "$x,32,1846,1048"
    afirma "vertical $lado" "let p=$D.painel; p.height>p.width && Math.abs(p.get_transformed_position()[1]+p.height/2-556)<2" true
    afirma "launcher quadrado $lado" "let b=$D.esquerda.get_first_child(); b.width===b.height" true
    foto "$lado"
    js "$A._box.get_first_child().showLabel(); 1" >/dev/null; sleep .4
    afirma "dica ao lado $lado" "let l=$A._box.get_first_child().label, x=l.get_transformed_position()[0]; x>=74 && x+l.width<=1846" true
    js "$A._box.get_first_child().hideLabel(); 1" >/dev/null
    js "const b=$D._downloads; $D._onda(b.get_transformed_position()[1]+b.height/2); 1" >/dev/null; sleep .4
    afirma "amplia $lado" "$D._downloads.scale_y>1" true
    js "$D.pilha.pasta='$XDG_DATA_HOME'; 1" >/dev/null
    js "$D._onda(null); $D.pilha.menu.open(); 1" >/dev/null; sleep .6
    foto "menu-$lado"
    afirma "menu na tela $lado" "const m=$D.pilha.menu.actor; m.mapped && m.x>=0 && m.x+m.width<=1920" true
    js "$D.pilha.menu.close(); 1" >/dev/null; sleep .4
    delta=10; [ "$lado" = right ] && delta=-10
    read -r X Y <<<"$(centro "$D._separador")"
    mover "$X" "$Y"; botao 1; mover "$((X+delta))" "$Y"; botao 0
    afirma "redimensiona $lado" "$S.get_int('dock-icon-size')" 56
    mover 700 350
    js "$S.set_int('dock-icon-size',46); 1" >/dev/null; sleep .4
done
js "global.settings.set_strv('favorite-apps',$ids); 1" >/dev/null; sleep 1.6
foto cheia
afirma "todos os controles dentro da tela" "let b=$D._lixeira; b.get_transformed_position()[1]+b.height<=1080 && $D.painel.get_transformed_position()[1]>=32" true
afirma 'paginacao vertical' "const a=$A._rolagem.vadjustment; a.upper>a.page_size && $D.painel.height<=1048" true
js "$A._proximaPagina.emit('clicked',1); 1" >/dev/null; sleep .4
afirma 'avanca' "$A._rolagem.vadjustment.value>0" true
js "$S.set_boolean('autohide',true); 1" >/dev/null
janela org.cros.Um 1; sleep 2; js 'global.display.focus_window?.maximize()' >/dev/null; sleep 1
afirma 'oculta na direita' "$D.painel.translation_x>0" true
afirma 'o vidro some junto na direita' "[$D.fundo.translation_x===$D.painel.translation_x,$D.fundo.opacity].join()" true,0
js "$S.set_string('dock-position','left'); 1" >/dev/null; sleep 1
afirma 'oculta na esquerda' "$D.painel.translation_x<0" true
afirma 'o vidro some junto na esquerda' "[$D.fundo.translation_x===$D.painel.translation_x,$D.fundo.opacity].join()" true,0
mover 0 510; sleep .6
afirma 'borda revela' "$D.painel.translation_x" 0
afirma 'e o vidro volta' "[$D.fundo.translation_x,$D.fundo.opacity,$D.painel.opacity].join()" 0,255,255
js "$S.reset('autohide'); $S.reset('dock-position'); 1" >/dev/null; sleep 1
js "global.display.focus_window?.maximize(); $S.set_boolean('autohide',true); 1" >/dev/null; sleep 1.5
afirma 'embaixo, o vidro some junto' "[$D.fundo.translation_y>0,$D.fundo.translation_y===$D.painel.translation_y,$D.fundo.opacity].join()" true,true,0
js "$S.reset('autohide'); 1" >/dev/null; sleep 1
afirma 'desligar devolve o vidro' "[$D.fundo.translation_y,$D.fundo.opacity].join()" 0,255
afirma 'volta ao rodape' "$AREA" 0,32,1920,974
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -6 | grep .; then FALHAS=$((FALHAS+1)); fi
