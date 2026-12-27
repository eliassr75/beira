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
js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8; avisar 'Topo' 2; sleep .9
afirma 'desativar devolve ao topo' "let [x,y]=$B.get_transformed_position(); [Math.round(y),$B.margin_bottom,Math.abs(x+$B.width/2-960)<2].join()" 32,0,true
if grep -nE "$UUID" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
