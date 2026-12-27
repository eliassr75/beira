# Usado pelos casos caso-encaixes*.sh.
N="$EXT._encaixes"; S="$EXT._settings"; MO='global.display.focus_window'
W="global.get_window_actors().map(a=>a.meta_window)"; um="$W.find(w=>w.title==='org.cros.Um 0')"; dois="$W.find(w=>w.title==='org.cros.Dois 0')"
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .12; }
aperta(){ js "global.vp.notify_button(global.get_current_time(),1,1)" >/dev/null; sleep .15; }
solta(){ js "global.vp.notify_button(global.get_current_time(),1,0)" >/dev/null; sleep "${1:-.8}"; }
tecla(){ local k; for k in "$@"; do js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,1)" >/dev/null; done; for k in $(echo "$@" | tac -s' '); do js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; done; sleep .5; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
rect(){ echo "let r=$1.get_frame_rect(); [r.x,r.y,r.width,r.height].join()"; }
# espera a janela assentar no lugar
fica(){ for _ in $(seq 20); do [ "$(val "$(rect "$2")")" = "$3" ] && break; sleep .15; done; afirma "$1" "$(rect "$2")" "$3"; }
pega(){ js "$1.activate(global.get_current_time())" >/dev/null; sleep .5; read -r px py <<<"$(val "let r=$1.get_frame_rect(); [r.x+Math.round(r.width/2)-60,r.y+20].join(' ')")"; mouse "$px" "$py"; aperta; }
leva(){ mouse $((px+30)) $((py+90)); mouse 900 300; mouse 960 120; mouse 960 34; sleep .2; }
CEL="$N._painel?.celulas"
solto(){ js "let w=$1; let ta=Main.extensionManager.lookup('tiling-assistant@ubuntu.com').stateObj; if (w.isTiled) ta?._twm?.untile(w); w.unmaximize(); w.move_resize_frame(true,$2,300,500,300); 1" >/dev/null; sleep .5; }

janela org.cros.Um 1; sleep 2; janela org.cros.Dois 1; sleep 2
js "$S.set_boolean('snap-suggestions',false)" >/dev/null
rodada(){ # $1: rotulo
solto "$um" 300; solto "$dois" 900
pega "$um"; mouse $((px+20)) $((py+60)); afirma "$1: arrastar longe do topo nao mostra o painel" "!!$N._painel" false
leva; afirma "$1: perto do topo, mostra" "[!!$N._painel,$CEL.length].join()" true,11
read -r cx cy <<<"$(centro "$CEL[0].ator")"; mouse "$cx" "$cy"; sleep .4; foto "encaixes-$1"
afirma "$1: destaca a parte e mostra onde vai ficar" "[$CEL[0].ator.has_style_class_name('alvo'),$N._previa._rect?.width].join()" true,960
solta; fica "$1: soltar encaixa na metade" "$um" 0,0,960,1032
afirma "$1: painel some" "[!!$N._painel,$N._previa._showing,Main.modalCount].join()" false,false,0
pega "$um"; mouse $((px+30)) $((py+60)); mouse 700 400; sleep .3; mouse 720 420; solta
afirma "$1: ao arrastar de volta, recupera o tamanho" "let r=$um.get_frame_rect(); [r.width,r.height].join()" 500,300
afirma "$1: e continua sob o mouse" "let r=$um.get_frame_rect(); r.x<=720&&720<=r.x+r.width&&r.y<=420&&420<=r.y+r.height" true
solto "$um" 300; pega "$um"; leva; mouse 960 300; sleep .2; afirma "$1: afastar fecha" "!!$N._painel" false
mouse 960 34; sleep .2; read -r cx cy <<<"$(centro "$CEL[3].ator")"; mouse "$cx" "$cy"; solta; fica "$1: um terco" "$um" 1280,0,640,1032
solto "$um" 300; pega "$um"; leva; mouse 960 0; sleep .3; solta; afirma "$1: a borda do topo continua maximizando" "$um.is_maximized()" true
solto "$um" 300; pega "$um"; leva; read -r cx cy <<<"$(centro "$CEL[0].ator")"; mouse "$cx" "$cy"; tecla Escape; solta
afirma "$1: Esc cancela o arraste" "let r=$um.get_frame_rect(); [r.width,!!$N._painel].join()" 500,false
}
sem_erros(){ if grep -nE "$UUID|tiling-assistant@|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi; }
