T='Main.messageTray'; B="$T._bannerBin"; P='Main.panel'; S="$EXT._settings"
js 'const C=imports.gi.Clutter; global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vp.notify_absolute_motion(0,600,300); 1' >/dev/null
avisar(){ gdbus call --session --dest org.freedesktop.Notifications --object-path /org/freedesktop/Notifications --method org.freedesktop.Notifications.Notify Teste 0 '' "$1" 'Corpo da mensagem' '[]' "{\"urgency\": <byte $2>}" 5000 >/dev/null; }
LUGAR="let [x,y]=$B.get_transformed_position(); [$T.visible,Math.round(x+$B.width),Math.round(y+$B.height)].join()"
fechar(){ js "$T._notification?.destroy()" >/dev/null; sleep .7; }
avisar 'Embaixo' 2; sleep .9; foto aviso
afirma 'aviso no canto inferior direito, acima da barra' "$LUGAR" true,1920,1032
fechar; afirma 'aviso some por completo' "[$T.visible,$B.get_n_children()].join()" false,0
js "$P._updatePanel()" >/dev/null; avisar 'De novo' 2; sleep .9
afirma 'mantem o lugar apos mudar sessao' "$LUGAR" true,1920,1032; fechar
js "$S.set_boolean('autohide',true)" >/dev/null; sleep .6; avisar 'Oculta' 2; sleep .9
afirma 'com ocultar ligado, fica acima da barra' "$LUGAR" true,1920,1032; fechar
js "$S.set_int('shelf-height',60)" >/dev/null; sleep .5; avisar 'Alta' 2; sleep .9
afirma 'acompanha a altura da barra' "$LUGAR" true,1920,1020; fechar
js "$S.reset('shelf-height'); $S.reset('autohide')" >/dev/null; sleep .6
# mouse a caminho do aviso adia o fechamento; afastando-se, nao
avisar 'Mouse' 1; sleep .9
afirma 'mouse descendo segura o aviso' "$T._lastSeenMouseY=100; $T._notificationTimeout(); $T._notificationTimeoutId>0" true
afirma 'mouse subindo nao segura' "imports.gi.GLib.source_remove($T._notificationTimeoutId); $T._lastSeenMouseY=900; $T._useLongerNotificationLeftTimeout=false; $T._notificationTimeout(); $T._notificationTimeoutId" 0
fechar
# tamanho do aviso
MED="let b=$T._banner; [b.width,Math.round(b.get_theme_node().get_font().get_size()/1024*10)/10,b._icon.width].join()"
avisar 'Tamanho' 2; sleep .9; BASE=$(val "$MED"); IFS=, read -r L0 F0 I0 <<<"$BASE"
js "$S.set_int('notification-size',130)" >/dev/null; sleep .5; foto aviso-grande
afirma 'aviso aberto cresce na hora' "let b=$T._banner; [Math.abs(b.width/$L0-1.3)<.02,Math.abs(b.get_theme_node().get_font().get_size()/1024/$F0-1.3)<.03].join()" true,true
afirma 'aviso grande continua no canto' "$LUGAR" true,1920,1032; fechar
js "$S.set_int('notification-size',80)" >/dev/null; avisar 'Pequeno' 2; sleep .9; foto aviso-pequeno
afirma 'aviso novo ja nasce menor' "Math.abs($T._banner.width/$L0-.8)<.02" true
afirma 'aviso pequeno continua no canto' "$LUGAR" true,1920,1032
js "$S.reset('notification-size')" >/dev/null; sleep .4
afirma 'volta ao tamanho padrao' "$MED" "$BASE"; fechar
gdbus call --session --dest org.freedesktop.Notifications --object-path /org/freedesktop/Notifications --method org.freedesktop.Notifications.Notify Teste 0 '/usr/share/pixmaps/debian-logo.png' 'Com imagem' 'Corpo' '[]' "{'urgency': <byte 2>, 'image-path': <'/usr/share/icons/Yaru/48x48/apps/calculator-app.png'>}" 5000 >/dev/null; sleep .9
I1=$(val "$T._banner._icon.width"); js "$S.set_int('notification-size',130)" >/dev/null; sleep .5
afirma 'imagem do aviso acompanha' "Math.abs($T._banner._icon.width/$I1-1.3)<.05" true; fechar
js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8; avisar 'Topo' 2; sleep .9
afirma 'desativar devolve o tamanho' "$T._banner.width" "$L0"
afirma 'desativar devolve ao topo' "let [x,y]=$B.get_transformed_position(); [Math.round(y),$B.margin_bottom,Math.abs(x+$B.width/2-960)<2].join()" 32,0,true
if grep -nE "$UUID" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
