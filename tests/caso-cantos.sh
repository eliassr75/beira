K="$EXT._cantos"; S="$EXT._settings"; W='global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith("org.cros"))'; MIN="$W.map(w=>w.minimized).sort().join()"
js 'global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
# empurra(x inicial, y inicial, dx, dy)
empurra(){ js "global.vp.notify_absolute_motion(0,$1,$2); 1" >/dev/null; sleep .2; for _ in $(seq "${5:-5}"); do js "global.vp.notify_relative_motion(imports.gi.GLib.get_monotonic_time(),$3,$4); 1" >/dev/null; done; sleep 1.2; js "global.vp.notify_absolute_motion(0,900,500); 1" >/dev/null; sleep .3; }
sup_esq(){ empurra 20 15 -40 -40; }; sup_dir(){ empurra 1900 15 40 -40; }; inf_dir(){ empurra 1900 1065 40 40; }; inf_esq(){ empurra 20 1065 -40 40; }
afirma 'desligados por padrao' "$K._pressoes.length" 0
sup_esq; afirma 'desligado, empurrar nao faz nada' 'Main.overview.visible' false
janela org.cros.Um 1; janela org.cros.Dois 1; sleep 3; afirma 'duas janelas abertas' "$MIN" false,false
js "$S.set_enum('corner-top-left',1); $S.set_enum('corner-bottom-right',2); $S.set_enum('corner-bottom-left',3); 1" >/dev/null; sleep .3
sup_esq; afirma 'canto abre as janelas' 'Main.overview.visible' true; sup_esq; sleep .5; afirma 'e fecha' 'Main.overview.visible' false
inf_dir; foto cantos; afirma 'canto mostra a area de trabalho' "$MIN" true,true
inf_dir; afirma 'de novo, devolve as janelas' "$MIN" false,false
js "$W[0].minimize(); 1" >/dev/null; sleep .8; inf_dir; inf_dir; afirma 'a que ja estava recolhida continua' "$MIN" false,true
js "$W.forEach(w=>w.unminimize()); 1" >/dev/null; sleep .8
empurra 1900 1065 40 0 8; afirma 'empurrar so para o lado tambem vale' "$MIN" true,true; inf_dir; js "$W[0].minimize(); 1" >/dev/null; sleep .8
# ja no canto quando a opcao liga: sair de la num salto nao e empurrar
sai(){ js "$S.set_enum('$1',0); global.vp.notify_absolute_motion(0,$2,$3); 1" >/dev/null; sleep .3; js "$S.set_enum('$1',$4); 1" >/dev/null; sleep .3; js "global.vp.notify_absolute_motion(0,900,500); 1" >/dev/null; sleep 1; }
sai corner-bottom-right 1919 1079 2; sai corner-top-left 0 0 1
afirma 'sair depressa do canto nao conta' "[$MIN,Main.overview.visible].join()" false,true,false
inf_esq; afirma 'canto abre o launcher' "$EXT._barras.principal.launcher.painel.menu.isOpen" true; js "$EXT._barras.principal.launcher.painel.menu.close(); 1" >/dev/null; sleep .5
js "global.vp.notify_absolute_motion(0,700,500); global.vp.notify_button(0,1,1); 1" >/dev/null; inf_dir; js "global.vp.notify_button(0,1,0); 1" >/dev/null; sleep .4
afirma 'arrastando, o canto nao age' "$MIN" false,true
sup_dir; afirma 'canto sem acao nao faz nada' "[$MIN,Main.overview.visible].join()" false,true,false
gsettings set org.gnome.desktop.interface enable-hot-corners true; sleep .5
afirma 'canto do GNOME ligado: o nosso cede' "$K._pressoes.map(p=>p.chave).join()" corner-bottom-left,corner-bottom-right
gsettings set org.gnome.desktop.interface enable-hot-corners false; sleep .5; afirma 'e volta' "$K._pressoes.length" 3
js "$S.set_enum('corner-bottom-right',0); 1" >/dev/null; sleep .3; afirma 'sem o canto, a barreira da barra volta' "!!Main.layoutManager._rightPanelBarrier" true; js "$S.set_enum('corner-bottom-right',2); 1" >/dev/null; sleep .3; afirma 'com ele, fica so uma' "!!Main.layoutManager._rightPanelBarrier" false
js "$W.find(w=>!w.minimized).make_fullscreen(); 1" >/dev/null; sleep 1; inf_dir; afirma 'em tela cheia nao age' "$MIN" false,true
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
