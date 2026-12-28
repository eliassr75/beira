B="$EXT._bateria"; S="$EXT._settings"; AV="Main.messageTray.getSources().flatMap(s=>s.notifications).filter(n=>n.title.startsWith('Economia')).length"
gjs -m "$RAIZ/tests/bateria-falsa.js" & FALSA=$!; sleep 1.5
bat(){ gdbus call --session --dest org.freedesktop.UPower --object-path /teste --method org.cros.Teste.Bateria "$1" "$2" >/dev/null; sleep .5; }
PERFIL="$B._perfis?.get_cached_property('ActiveProfile').deepUnpack()"
afirma 'vem desligada' "[$S.get_boolean('battery-saver'),!!$B._leitura].join()" false,false
js "$B._barramento=imports.gi.Gio.DBus.session; $S.set_boolean('battery-saver',true); 1" >/dev/null; sleep .8
afirma 'com bateria sobrando, nada muda' "[$PERFIL,$B._pedido].join()" balanced,
bat 35 2; foto bateria; afirma 'no nivel escolhido, economiza e avisa' "[$PERFIL,$AV].join()" power-saver,1
bat 38 2; afirma 'pouco acima, continua' "$PERFIL" power-saver
bat 38 1; afirma 'no carregador, volta ao modo de antes' "[$PERFIL,$B._pedido].join()" balanced,
bat 20 2; afirma 'fora do carregador, economiza de novo' "$PERFIL" power-saver
gdbus call --session --dest org.freedesktop.UPower --object-path /teste --method org.cros.Teste.Escolher performance >/dev/null; sleep .4; bat 18 2
afirma 'respeita quem escolheu outro modo' "$PERFIL" performance
bat 30 1; gdbus call --session --dest org.freedesktop.UPower --object-path /teste --method org.cros.Teste.Escolher balanced >/dev/null; bat 25 2; afirma 'depois de carregar, volta a valer' "$PERFIL" power-saver
js "global.pf=$B._perfis; $S.set_boolean('battery-saver',false); 1" >/dev/null; sleep .5; afirma 'desligar a opcao solta' "global.pf.get_cached_property('ActiveProfile').deepUnpack()" balanced
js "$S.set_boolean('battery-saver',true); 1" >/dev/null; sleep .6; afirma 'religar com pouca bateria economiza' "$PERFIL" power-saver
js "global.pf=$B._perfis; $EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar solta' "global.pf.get_cached_property('ActiveProfile').deepUnpack()" balanced
js "$S; $EXT.getSettings().set_boolean('battery-saver',false); $EXT.enable(); 1" >/dev/null; sleep .8; kill $FALSA
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
