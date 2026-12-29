P="$EXT._perfis"; S="$EXT._settings"; Q=Main.panel.statusArea.quickSettings; G2="s=>new imports.gi.Gio.Settings({schema_id:s})"
EST="[$P.atual,($G2)('org.gnome.desktop.notifications').get_boolean('show-banners'),$S.get_boolean('unread-badges'),$S.get_boolean('autohide'),($G2)('org.gnome.desktop.interface').get_boolean('enable-animations'),$EXT._acordado.ligado].join()"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
bloco(){ js "$P.alternar('$1'); 1" >/dev/null; sleep .6; }
gjs -m "$RAIZ/tests/bateria-falsa.js" & FALSA=$!; gjs -m "$RAIZ/tests/sessao-falsa.js" >/dev/null & SES=$!; sleep 1.5; js "$P._barramento=imports.gi.Gio.DBus.session; 1" >/dev/null
energia(){ gdbus call --session --dest org.freedesktop.UPower --object-path /org/freedesktop/UPower/PowerProfiles --method org.freedesktop.DBus.Properties.Get org.freedesktop.UPower.PowerProfiles ActiveProfile; }
tem(){ local o; for _ in $(seq 20); do o=$(energia); [[ "$o" = *"$2"* ]] && break; sleep .1; done; [[ "$o" = *"$2"* ]] && echo "ok    $1" || { echo "FALHA $1: $o"; FALHAS=$((FALHAS+1)); }; }
NORMAL=,true,true,false,true,false
afirma 'comeca sem perfil' "[$EST,$P._bloco.checked,$P._indicador.icone.visible].join()" "$NORMAL,false,false"
js "$Q.menu.open(); $P._bloco.emit('clicked',1); 1" >/dev/null; sleep 1; foto perfis; afirma 'clicar mostra os perfis' "$P._bloco.menu.isOpen" true; js "$Q.menu.close(); 1" >/dev/null; sleep .4
bloco work; afirma 'trabalho' "[$EST,$P._bloco.subtitle,$P._indicador.icone.visible].join()" 'work,false,false,false,true,false,Trabalho,true'
bloco present; afirma 'trocar devolve um e aplica o outro' "$EST" present,false,true,true,true,true
bloco present; afirma 'escolher o mesmo desliga' "$EST" "$NORMAL"
bloco battery; afirma 'bateria' "$EST" battery,true,true,false,false,false; tem 'economiza energia' power-saver
js "$P.terminar(); 1" >/dev/null; sleep .4; afirma 'desligar devolve' "$EST" "$NORMAL"; tem 'e o modo de energia' balanced
js "$P.alternar('battery'); $P.terminar(); 1" >/dev/null; sleep .6; tem 'desligar antes da resposta tambem solta' balanced
# escolhas da pessoa
js "$S.set_boolean('autohide',true); 1" >/dev/null; bloco present; js "$P.terminar(); 1" >/dev/null; afirma 'o que ja estava ligado continua' "$S.get_boolean('autohide')" true
js "$S.reset('autohide'); 1" >/dev/null; bloco present; js "$P.terminar(); 1" >/dev/null; afirma 'o padrao volta a ser padrao' "$S.get_user_value('autohide')===null" true
bloco present; js "$S.set_boolean('autohide',false); $P.terminar(); 1" >/dev/null; afirma 'o que mudou durante o perfil fica' "[$S.get_user_value('autohide')!==null,$S.get_boolean('autohide')].join()" true,false
js "$EXT._acordado.iniciar(60); 1" >/dev/null; bloco present; js "$P.terminar(); 1" >/dev/null; afirma 'o nao dormir de antes continua' "$EXT._acordado.ligado" true; js "$EXT._acordado.parar(); 1" >/dev/null
B="($G2)('org.gnome.desktop.notifications').get_boolean('show-banners')"
bloco work; js "$EXT._foco.iniciar(25); $P.terminar(); 1" >/dev/null; afirma 'com o foco por cima, segue em silencio' "$B" false; js "$EXT._foco.parar(); 1" >/dev/null; afirma 'e o foco devolve no fim' "$B" true
js "$EXT._foco.iniciar(25); 1" >/dev/null; bloco work; js "$P.terminar(); 1" >/dev/null; afirma 'perfil por cima do foco devolve certo' "[$B,$S.get_int64('focus-until')].join()" true,0
js "$S.set_value('profiles',new imports.gi.GLib.Variant('a{sas}',{work:['hide-shelf','inventada']})); 1" >/dev/null; bloco work; afirma 'segue o que a pessoa escolheu' "$EST" work,true,true,true,true,false; js "$P.terminar(); $S.reset('profiles'); 1" >/dev/null
# bloquear, desativar e cair
bloco present; js "let m=Main.sessionMode,v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1.2; afirma 'continua depois de bloquear a tela' "[$EST,$P._bloco.checked].join()" present,false,true,true,true,true,true
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'desativar a barra devolve tudo' "$EST" "$NORMAL"
bloco present; kill -9 $PID; wait $PID 2>/dev/null; sleep 1; iniciar; pronto; js 'Main.overview.hide()' >/dev/null
afirma 'se a sessao cair, o proximo login devolve' "[$EST,$S.get_string('profile-active')].join()" "$NORMAL,"
kill $FALSA $SES
if grep -nE "$UUID|already disposed|JS ERROR|barlevel" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
