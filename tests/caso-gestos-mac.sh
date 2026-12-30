# Os gestos do touchpad chegam ao GNOME por estes rastreadores; aqui eles recebem os mesmos sinais.
S="$EXT._settings"; W=global.workspace_manager
janela org.cros.Um 1; janela org.cros.Dois 1; sleep 2.5
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; gsettings set org.gnome.mutter dynamic-workspaces false; gsettings set org.gnome.desktop.wm.preferences num-workspaces 3; sleep 1
gesto(){ # rastreador total
    js "global.g=($1)._touchpadGesture; global.t0=global.get_current_time(); global.g.emit('begin',global.t0,900,500); 1" >/dev/null
    for i in 1 2 3 4; do js "global.g.emit('update',global.t0+$i*30,$2/4,400); 1" >/dev/null; sleep .04; [ $i = 2 ] && MEIO=$(val "${3:-0}"); done
    js "global.g.emit('end',global.t0+400,400); 1" >/dev/null; sleep .9; }
M="Main.wm._workspaceAnimation._swipeTracker"
gesto "$M" 320; afirma 'tres dedos trocam de mesa' "$W.get_active_workspace_index()" 1
gesto "$M" -320; afirma 'e voltam' "$W.get_active_workspace_index()" 0
gesto "$M" 60; afirma 'gesto curto nao troca' "$W.get_active_workspace_index()" 0
js 'Main.overview.show(); 1' >/dev/null; sleep .9; js 'Main.overview.hide(); 1' >/dev/null; sleep .9
O="Main.overview._swipeTracker"
gesto "$O" 320 "Main.overview._overview.controls._stateAdjustment.value"; afirma 'para cima abre a visao geral' "Main.overview.visible" true
echo "      no meio do gesto a visao estava em $MEIO"
case "$MEIO" in 0.[1-9]*) echo 'ok    a visao acompanha os dedos';; *) echo "FALHA acompanha: $MEIO"; FALHAS=$((FALHAS+1));; esac
foto visao; gesto "$O" 320; afirma 'de novo abre a grade' "Main.overview._overview.controls._stateAdjustment.value" 2
gesto "$O" -640; js 'Main.overview.hide(); 1' >/dev/null; sleep .6; afirma 'para baixo fecha' "Main.overview.visible" false
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
