BOX='Main.layoutManager.panelBox'; P='Main.panel'
AREA='let w=Main.layoutManager.getWorkAreaForMonitor(0); [w.x,w.y,w.width,w.height].join()'
afirma 'extensao ativa' "Main.extensionManager.lookup('$UUID')?.state" 1
afirma 'barra embaixo, 48 px' "[$BOX.y,$BOX.height].join()" 1032,48
afirma 'area util' "$AREA" 0,0,1920,1032
afirma 'data a direita, antes do status' "let c=$P._rightBox.get_children(); c.indexOf($P.statusArea.quickSettings.container)-c.indexOf($P.statusArea.dateMenu.container)" 1
afirma 'activities oculto' "$P.statusArea.activities.container.visible" false
js 'Main.layoutManager._monitorsChanged()' >/dev/null; sleep .5
afirma 'continua embaixo apos mudar monitor' "$BOX.y" 1032
js "$P._updatePanel()" >/dev/null; sleep .3
afirma 'ordem mantida apos mudar sessao' "[$P._rightBox.contains($P.statusArea.dateMenu.container),$P.statusArea.activities.container.visible].join()" true,false
afirma 'menus abrem para cima' "[$P.statusArea.quickSettings,$P.statusArea.dateMenu].map(i=>i.menu._boxPointer._userArrowSide).join()" 2,2
js "let B=Object.getPrototypeOf($P.statusArea.dateMenu.constructor); let b=new B(0,'x'); b.menu.addAction('a',()=>{}); $P.addToStatusArea('teste',b)" >/dev/null; sleep .3
afirma 'bandeja nova abre para cima' "$P.statusArea.teste?.menu._boxPointer._userArrowSide" 2
js "$P.statusArea.teste?.destroy()" >/dev/null

APPS="$EXT._apps"; ITENS="$APPS._box.get_children().filter(c=>c.child?.app)"
js "$EXT._launcher.emit('clicked',1)" >/dev/null; sleep 1; foto grade
afirma 'launcher abre a grade' "[Main.overview.visible,Main.overview.dash.showAppsButton.checked,Main.overview.dash.visible].join()" true,true,false
js "$EXT._launcher.emit('clicked',1)" >/dev/null; sleep 1
afirma 'launcher fecha a grade' "Main.overview.visible" false
js "$P.toggleQuickSettings()" >/dev/null; sleep .7; foto status; js "$P.closeQuickSettings()" >/dev/null; sleep .4
js "$P.toggleCalendar()" >/dev/null; sleep .7; foto calendario; js "$P.closeCalendar()" >/dev/null; sleep .4
gdbus call --session --dest org.freedesktop.Notifications --object-path /org/freedesktop/Notifications --method org.freedesktop.Notifications.Notify Teste 0 '' 'Notificação de teste' 'Corpo da mensagem' '[]' '{"urgency": <byte 2>}' 5000 >/dev/null; sleep 1; foto notificacao
js "Main.messageTray._bannerBin.get_first_child()?.get_first_child?.(); Main.messageTray._expireNotification()" >/dev/null

SCH="$EXT._settings"
js "$SCH.set_int('shelf-height',60); $SCH.set_int('icon-size',40)" >/dev/null; sleep 1
afirma 'tamanho muda ao vivo' "[$BOX.y,$BOX.height,$APPS.iconSize].join()" 1020,60,40
js "$SCH.reset('shelf-height'); $SCH.reset('icon-size')" >/dev/null; sleep 1
js "global.settings.set_strv('favorite-apps', imports.gi.Shell.AppSystem.get_default().get_installed().filter(a=>a.should_show()).slice(0,40).map(a=>a.get_id()))" >/dev/null; sleep 2; foto muitos-apps
afirma 'muitos apps nao cobrem o status' "let a=$APPS.get_transformed_position()[0]+$APPS.width, r=$P._rightBox.get_transformed_position()[0]; a<=r && $P._rightBox.width>=$P._rightBox.get_preferred_width(-1)[1]" true
afirma 'icones encolheram' "$APPS.iconSize<32" true

if grep -nE "$UUID|ensure_style" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
