BOX='Main.layoutManager.panelBox'; P='Main.panel'; S="$EXT._settings"; APPS="$EXT._barras.principal.apps"
AREA='let w=Main.layoutManager.getWorkAreaForMonitor(0); [w.y,w.height].join()'
js 'const C=imports.gi.Clutter; global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; }
direito(){ js 'global.vp.notify_button(global.get_current_time(),3,1)' >/dev/null; js 'global.vp.notify_button(global.get_current_time(),3,0)' >/dev/null; }
mouse 600 400
# menu de contexto
mouse 400 1056; sleep .3; direito; sleep .7; foto menu-barra
afirma 'grupos ao lado so no tema macOS' "$EXT._barras.principal._menu.menu._getMenuItems().some(i=>i.label?.text==='Grupos de janelas ao lado')" false
afirma 'botao direito abre o menu acima da barra' "let m=$EXT._barras.principal._menu.menu; let [,y]=m.actor.get_transformed_position(); m.isOpen && y>700 && y+m.actor.height<=1040" true
js "$EXT._barras.principal._menu.menu.close()" >/dev/null; mouse 600 400; sleep .4
# posicao
js "$S.set_string('apps-position','left')" >/dev/null; sleep .8; foto esquerda
afirma 'apps a esquerda, depois do launcher' "[$P._leftBox.contains($APPS),$APPS.get_transformed_position()[0]>=$EXT._barras.principal.launcher.width,$APPS.get_transformed_position()[0]<100].join()" true,true,true
js "$S.set_string('apps-position','center')" >/dev/null; sleep .5
afirma 'apps voltam ao centro' "$P._centerBox.contains($APPS)" true
# cor e transparencia
COR="let c=$P.get_theme_node().get_background_color(); [c.red,c.green,c.blue,c.alpha].join()"
PADRAO=$(val "$COR")
js "$S.set_string('bar-color','#ffffff')" >/dev/null; sleep .5; foto cor-clara
afirma 'cor escolhida' "$COR" 255,255,255,255
afirma 'texto escurece sobre cor clara' "$P.statusArea.dateMenu.get_theme_node().get_foreground_color().red<80" true
js "$S.set_int('opacity',60)" >/dev/null; sleep .5
afirma 'transparencia' "$COR" 255,255,255,153
js "$S.reset('bar-color')" >/dev/null; sleep .5; foto transparente
afirma 'transparencia com a cor do tema' "$COR" "${PADRAO%,*},153"
js 'Main.overview.show()' >/dev/null; sleep .8; js 'Main.overview.hide()' >/dev/null; sleep .8
afirma 'transparencia resiste ao overview' "$COR" "${PADRAO%,*},153"
js "$S.reset('opacity')" >/dev/null; sleep .5
afirma 'volta ao padrao' "$COR" "$PADRAO"
# ocultar automaticamente
VIS="$P.translation_y===0"
js "$S.set_boolean('autohide',true)" >/dev/null; sleep .8
afirma 'sem janelas continua visivel' "$VIS" true
afirma 'janelas podem usar a tela toda' "$AREA" 0,1080
janela org.cros.Um 1; sleep 2.5
afirma 'janela longe da barra: visivel' "$VIS" true
js 'global.display.focus_window.maximize()' >/dev/null; sleep 1; foto oculta
afirma 'janela por cima: oculta' "$P.translation_y" 48
mouse 900 1079; sleep .8; foto revelada
afirma 'mouse na borda revela' "$VIS" true
mouse 900 1056; sleep .8
afirma 'continua com o mouse em cima' "$VIS" true
mouse 900 400; sleep 1.2
afirma 'some quando o mouse sai' "$VIS" false
js "$P.toggleQuickSettings()" >/dev/null; sleep 1.3
afirma 'menu por atalho mantem a barra' "[$VIS,$P.statusArea.quickSettings.menu.isOpen].join()" true,true
js "$P.closeQuickSettings()" >/dev/null; sleep 1.3
afirma 'some ao fechar o menu' "$VIS" false
js 'Main.overview.show()' >/dev/null; sleep 1
afirma 'visivel no overview' "$VIS" true
js 'Main.overview.hide()' >/dev/null; sleep 1.2
js 'global.display.focus_window.minimize()' >/dev/null; sleep 1
afirma 'volta ao minimizar' "$VIS" true
js 'global.get_window_actors().map(a=>a.meta_window).find(w=>w.title?.startsWith("org.cros")).unminimize()' >/dev/null; sleep 1
js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8
afirma 'desativar oculta deixa tudo limpo' "[$P.translation_y,$P.track_hover,$BOX.clip_to_allocation,$BOX.y,$P.style||''].join()" 0,false,false,0,
afirma 'area util original' "$AREA" 32,1048
js "Main.extensionManager.enableExtension('$UUID')" >/dev/null; sleep 1.2
afirma 'reativar mantem a opcao' "$P.translation_y" 48
js "$S.set_boolean('autohide',false)" >/dev/null; sleep 1
afirma 'desligar a opcao devolve o espaco' "[$VIS,(()=>{let w=Main.layoutManager.getWorkAreaForMonitor(0);return w.height})()].join()" true,1032
if grep -nE "$UUID|ensure_style" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
