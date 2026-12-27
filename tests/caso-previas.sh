V="$EXT._previas"; APPS="$EXT._barras.principal.apps"; S="$EXT._settings"; P='Main.panel'; C="$V._cartoes"
js 'const C=imports.gi.Clutter; global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; }
botao(){ js "global.vp.notify_button(global.get_current_time(),$1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),$1,0)" >/dev/null; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
W="global.get_window_actors().map(a=>a.meta_window)"
ICONE="$APPS._box.get_children().find(c=>c.child?.app?.get_windows().some(w=>w.title?.startsWith('org.cros.Dois'))).child"
SEM="$APPS._box.get_children().find(c=>c.child?.app?.get_id()==='org.gnome.Nautilus.desktop').child"
mouse 600 300; janela org.cros.Dois 2; sleep 3
mouse $(centro "$ICONE"); sleep .15; afirma 'nao abre na hora' "$V.aberta" false
sleep .9; foto previas
afirma 'mostra uma previa por janela' "[$V.aberta,$C.length].join()" true,2
afirma 'acima da barra e centrada no icone' "let a=$V._caixa; let [x,y]=a.get_transformed_position(); let i=$ICONE; let [ix]=i.get_transformed_position(); [y+a.height<=1032,Math.abs((x+a.width/2)-(ix+i.width/2))<=2].join()" true,true
afirma 'sem a dica de nome por cima' "$ICONE.get_parent().label.visible" false
afirma 'titulo da janela' "$C[0]._titulo.text" 'org.cros.Dois 0'
mouse $(centro "$C[0]"); sleep .9; afirma 'continua aberta com o mouse nela' "$V.aberta" true
botao 1; sleep .8; afirma 'clicar na previa foca a janela' "[global.display.focus_window?.title,$V.aberta].join()" 'org.cros.Dois 0,false'
mouse 600 300; sleep .4; js "$W.find(w=>w.title==='org.cros.Dois 1').minimize()" >/dev/null; sleep .8
mouse $(centro "$ICONE"); sleep 1.1; foto previa-minimizada
afirma 'janela minimizada tambem aparece' "$C.length" 2
mouse $(centro "$C[1]"); sleep .3; botao 1; sleep .9
afirma 'clicar restaura a minimizada' "let w=$W.find(w=>w.title==='org.cros.Dois 1'); [w.minimized,w.has_focus()].join()" false,true
mouse 600 300; sleep .4; mouse $(centro "$ICONE"); sleep 1.1
mouse $(centro "$C[0]._fechar"); sleep .3; foto previa-fechar; botao 1; sleep 1
afirma 'o X fecha so aquela janela' "[$V.aberta,$C.length,$C[0]._titulo.text].join()" 'true,1,org.cros.Dois 1'
mouse 600 300; sleep .9; afirma 'some quando o mouse sai' "[$V.aberta,$V._caixa.visible].join()" false,false
mouse $(centro "$SEM"); sleep 1.2; afirma 'app fechado mostra so o nome' "[$V.aberta,$SEM.get_parent().label.visible].join()" false,true
mouse $(centro "$ICONE"); sleep 1.1; botao 3; sleep .8; afirma 'botao direito troca a previa pelo menu' "[$V.aberta,$ICONE._menu?.isOpen].join()" false,true
js "$ICONE._menu.close()" >/dev/null; sleep .5; mouse 600 300; sleep .5
js "$S.set_boolean('window-previews',false)" >/dev/null; mouse $(centro "$ICONE"); sleep 1.2
afirma 'opcao desligada mostra o nome' "[$V.aberta,$ICONE.get_parent().label.visible].join()" false,true
js "$S.reset('window-previews')" >/dev/null; mouse 600 300; sleep .5
# muitas janelas cabem na tela
janela org.cros.Muitas 14; sleep 4; MUITAS="$APPS._box.get_children().find(c=>c.child?.app?.get_windows().some(w=>w.title?.startsWith('org.cros.Muitas'))).child"
mouse $(centro "$MUITAS"); sleep 1.3; foto muitas
afirma 'muitas janelas nao saem da tela' "let a=$V._caixa; let [x]=a.get_transformed_position(); [$C.length>=8,x>=0,x+a.width<=1920].join()" true,true,true
mouse 600 300; sleep .8
# ocultar automaticamente
js "$S.set_boolean('autohide',true); $W.find(w=>w.title==='org.cros.Dois 1').activate(0); $W.find(w=>w.title==='org.cros.Dois 1').maximize()" >/dev/null; sleep 1.5
mouse 960 1079; sleep .8; mouse $(centro "$ICONE"); sleep 1.1; mouse $(centro "$C[0]"); sleep 1.3
afirma 'barra oculta espera a previa' "[$V.aberta,$P.translation_y].join()" true,0
mouse 600 300; sleep 1.6; afirma 'e some depois dela' "[$V.aberta,$P.translation_y].join()" false,48
js "$S.reset('autohide')" >/dev/null; sleep .8
mouse $(centro "$ICONE"); sleep 1.1; js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8
afirma 'desativar com previa aberta nao deixa restos' "Main.uiGroup.get_children().filter(a=>a.style_class?.includes('chromeos-previas')).length" 0
if grep -nE "$UUID" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
