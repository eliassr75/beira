P='Main.panel.statusArea'; D="$EXT._dicas"; R="$D._rotulo"; TO="$P['chromeos-tote']"; HI="$P['chromeos-historico']"; FO="$P['chromeos-foco']"
js "$EXT._settings.set_boolean('clipboard-history',true); global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.POINTER_DEVICE); 1" >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep "${3:-.9}"; }
botao(){ js "global.vp.notify_button(global.get_current_time(),1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),1,0)" >/dev/null; sleep .7; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
VE="$R.visible?$R.text:''"
mouse 600 300; afirma 'sem o mouse, nada aparece' "$VE" ''
mouse $(centro "$HI"); foto dica; afirma 'historico' "$VE" 'Cópias e emojis (Super+V)'
afirma 'fica acima da barra' "let b=Main.layoutManager.panelBox; $R.y+$R.height<=b.y&&$R.y>b.y-100" true
afirma 'centrada no icone' "let [x]=$HI.get_transformed_position(); Math.abs(x+$HI.width/2-$R.x-$R.width/2)<=1" true
mouse $(centro "$TO") .4; afirma 'ao lado, troca sem esperar' "$VE" 'Downloads e capturas'
# A bandeja do Ubuntu tira este ícone simplificado depois de uns 3 s: ele entra só na hora.
gjs -m "$RAIZ/tests/indicador.js" Nuvem >/dev/null 2>&1 & I=$!
NU="Object.values($P).find(b=>b?.accessible_name==='Nuvem')"
for _ in $(seq 60); do [ "$(val "!!$NU?.mapped")" = true ] && break; sleep .1; done; sleep .2
mouse $(centro "$NU"); afirma 'app da bandeja' "$VE" Nuvem; foto bandeja; kill $I
mouse $(centro "$P.dateMenu"); afirma 'a data nao tem dica' "$VE" ''
mouse $(centro "$TO"); botao; afirma 'o menu aberto esconde a dica' "[$TO.menu.isOpen,$R.visible].join()" true,false
mouse 600 300 .3; botao; mouse 610 310; afirma 'saiu: some' "[$TO.menu.isOpen,$R.visible].join()" false,false
js "$EXT._foco.iniciar(25); 1" >/dev/null; sleep .5; mouse $(centro "$FO"); afirma 'modo foco' "$VE" 'Modo foco'
js "$EXT._foco.parar(); 1" >/dev/null; sleep .5; afirma 'o icone sumiu: a dica tambem' "$VE" ''
mouse 600 300; js "$EXT._settings.set_boolean('tote',false); $EXT._settings.set_boolean('tote',true); 1" >/dev/null; sleep .5
mouse $(centro "$TO"); afirma 'vale para botao criado depois' "$VE" 'Downloads e capturas'
js "global.rot=$R; $EXT._settings.set_boolean('tote',false); 1" >/dev/null; sleep .5; afirma 'botao desfeito: a dica dele some' "$R.visible&&$R.text==='Downloads e capturas'" false
js "$EXT._settings.set_boolean('tote',true); 1" >/dev/null; sleep .4; mouse 600 300 .3; mouse $(centro "$TO") .1
js "$EXT.disable(); 1" >/dev/null; sleep .8; afirma 'desativar no meio da espera tira tudo' "$D==null&&!Main.uiGroup.get_children().includes(global.rot)" true
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
