F="$EXT._foco"; S="$EXT._settings"; Q='Main.panel.statusArea.quickSettings'
B="$F._banners.get_boolean('show-banners')"; PIL="$F._botao?.visible"; TXT="$F._tempo.text"
AGORA='Math.floor(Date.now()/1000)'
AV="Main.messageTray.getSources().flatMap(s=>s.notifications).map(n=>n.title).join('|')"
afirma 'bloco nas configuracoes rapidas' "[$F._bloco.title,$Q.menu._grid.contains($F._bloco),$F._bloco.checked].join()" 'Modo foco,true,false'
afirma 'sem foco, nada na barra' "[$F._botao.visible,$B].join()" false,true
js "$Q.menu.open(); $F._bloco.menu.open()" >/dev/null; sleep 1; foto foco-menu; js "$Q.menu.close()" >/dev/null; sleep .6
js "$F.iniciar(25)" >/dev/null; sleep .5; foto foco
afirma 'comeca: silencia e mostra o tempo' "[$B,$PIL,$TXT,$F._bloco.checked].join()" 'false,true,25 min,true'
js "Main.notify('aviso durante o foco')" >/dev/null; sleep 1
afirma 'aviso nao aparece, mas fica guardado' "[!Main.messageTray._banner,$AV.includes('aviso durante o foco')].join()" true,true
js "$F._botao.menu.open()" >/dev/null; sleep .7; foto foco-pilula; js "$F._mais(10)" >/dev/null; sleep .3
afirma 'mais 10 minutos' "$TXT" '35 min'; js "$F._botao.menu.close()" >/dev/null; sleep .4
js "let m=Main.sessionMode, v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; global.preso=new imports.gi.Gio.Settings({schema_id:'org.gnome.desktop.notifications'}).get_boolean('show-banners'); $EXT.enable(); 1" >/dev/null; sleep 1.2
afirma 'bloquear a tela mantem o foco' "[global.preso,$B,$PIL,$TXT].join()" 'false,false,true,35 min'
js "$F.parar()" >/dev/null; sleep .4
afirma 'terminar devolve os avisos' "[$B,$PIL,$F._bloco.checked].join()" true,false,false
js "$S.set_int64('focus-until',$AGORA+2); $F._retomar()" >/dev/null; sleep 3.5; foto foco-fim
afirma 'no fim, avisa e devolve os avisos' "[$B,$PIL,Main.messageTray._banner?.notification?.title].join()" 'true,false,Tempo de foco concluído'
js "$F._banners.set_boolean('show-banners',false); $F.iniciar(50)" >/dev/null; sleep .3; js "$F.parar()" >/dev/null; sleep .3
afirma 'quem ja estava em nao perturbe continua' "$B" false; js "$F._banners.set_boolean('show-banners',true)" >/dev/null
js "$F.iniciar(25); $EXT.disable(); 1" >/dev/null; sleep .4
afirma 'desativar a barra devolve os avisos' "new imports.gi.Gio.Settings({schema_id:'org.gnome.desktop.notifications'}).get_boolean('show-banners')" true
# como apos um desligamento no meio do foco
js "let n=new imports.gi.Gio.Settings({schema_id:'org.gnome.desktop.notifications'}); n.set_boolean('show-banners',false); 1" >/dev/null
js "$S.set_int64('focus-until',$AGORA-90000); 1" >/dev/null
if [ "$(val "!!$S")" = false ]; then gsettings --schemadir "$XDG_DATA_HOME/gnome-shell/extensions/$UUID/schemas" set org.gnome.shell.extensions.chromeos-shelf focus-until $(($(date +%s)-90000)); fi
QA=$(val "$AV.split('Tempo de foco').length"); js "$EXT.enable(); 1" >/dev/null; sleep 1
afirma 'foco vencido com o computador desligado nao deixa mudo' "[$B,$PIL,$AV.split('Tempo de foco').length===$QA].join()" true,false,true
js "$F._bloco.emit('clicked',1)" >/dev/null; sleep .4; afirma 'clicar no bloco inicia 25 min' "$TXT" '25 min'
js "$F._bloco.emit('clicked',1)" >/dev/null; sleep .4; afirma 'clicar de novo termina' "[$B,$PIL].join()" true,false
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
