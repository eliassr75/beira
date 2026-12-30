B="$EXT._barras"; X="$B._extras"; S="$EXT._settings"; LM=Main.layoutManager; U="$X[0]"
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time(),$1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),$1,0)" >/dev/null; sleep .9; }
super(){ js 'global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Super_L,1)' >/dev/null; js 'global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Super_L,0)' >/dev/null; sleep 1; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
icone(){ echo "$1.apps._box.get_children().map(c=>c.child).find(c=>c?.app?.get_id()==='$2')"; }
M="$LM.monitors[$U.monitor]"
sleep .5; foto monitores
afirma 'dois monitores, uma barra a mais' "[$LM.monitors.length,$X.length,$U.monitor!==$LM.primaryIndex].join()" 2,1,true
afirma 'barra na base do outro monitor, na largura dele' "let c=$U.barra.caixa; [c.x===$M.x,c.y+c.height===$M.y+$M.height,c.width===$M.width,c.height].join()" true,true,true,48
afirma 'janelas nao passam por baixo dela' "let a=$LM.getWorkAreaForMonitor($U.monitor); [a.height,$M.height].join()" 752,800
afirma 'mesmos apps nas duas' "$B.todas.map(b=>b.apps._box.get_children().filter(c=>c.child?.app).map(c=>c.child.app.get_id()).join()).every((x,i,l)=>x===l[0]&&x!=='')" true
afirma 'mostra a mesma hora' "let l=$U.barra.direita.get_first_child().child.text; [l!=='',l===Main.panel.statusArea.dateMenu._clockDisplay.text].join()" true,true
mouse $(centro "$U.launcher"); botao 1; foto monitores-launcher
afirma 'launcher abre no monitor clicado' "let a=$U.launcher.painel._conteudo; let [x,y]=a.get_transformed_position(); [$U.launcher.painel.menu.isOpen,$B.principal.launcher.painel.menu.isOpen,x>=$M.x,y>=$M.y,y+a.height<=$M.y+752].join()" true,false,true,true,true
js "$U.launcher.painel.menu.close()" >/dev/null; sleep .5
js "$S.set_boolean('super-launcher',true)" >/dev/null; sleep .3; super
afirma 'Super abre o launcher onde o mouse esta' "$B.todas.map(b=>b.launcher.painel.menu.isOpen).join()" false,true
mouse 600 400; super; afirma 'e fecha mesmo com o mouse em outro monitor' "$B.todas.map(b=>b.launcher.painel.menu.isOpen).join()" false,false
super; afirma 'Super na principal' "$B.todas.map(b=>b.launcher.painel.menu.isOpen).join()" true,false; super
js "$S.reset('super-launcher')" >/dev/null
janela org.cros.Um 1; sleep 2.5; J="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title&&!w.skip_taskbar)"
js "$J.move_to_monitor($U.monitor); 1" >/dev/null; sleep 1
GEO="let w=$J; let [ok,r]=w.get_icon_geometry(); let m=$LM.monitors[w.get_monitor()]; [ok,w.get_monitor()===$U.monitor,r.x>=m.x&&r.x<m.x+m.width&&r.y>=m.y+m.height-48].join()"
afirma 'janela minimiza para a barra do seu monitor' "$GEO" true,true,true
ULT="$U.apps._box.get_children().filter(c=>c.child?.app).at(-1).child"
mouse $(centro "$ULT"); sleep 1; foto monitores-previa
afirma 'previa aparece no mesmo monitor' "let p=$EXT._previas; [p.aberta,p._caixa.x>=$M.x,p._caixa.y+p._caixa.height<=$M.y+752].join()" true,true,true
mouse 600 400; sleep .8
js "$S.set_boolean('autohide',true); $J.maximize(); 1" >/dev/null; sleep 1.5
afirma 'ocultar age so onde a janela cobre' "$B.todas.map(b=>b.barra.painel.translation_y).join()" 0,48
mouse $(val "[$M.x+400,$M.y+799].join(' ')"); sleep .8; afirma 'borda do outro monitor revela a dele' "$B.todas.map(b=>b.barra.painel.translation_y).join()" 0,0
mouse 600 400; js "$S.reset('autohide'); $J.unmaximize(); 1" >/dev/null; sleep 1.2
js "$J.make_fullscreen()" >/dev/null; sleep 1; afirma 'tela cheia esconde so a dele' "[$U.barra.caixa.visible,$LM.panelBox.visible].join()" false,true
js "$J.unmake_fullscreen()" >/dev/null; sleep 1
C=$(val "[$M.x+200,$M.y+780].join(' ')"); mouse $C; botao 3
afirma 'botao direito abre o menu ali' "let a=$U._menu.menu; let [x,y]=a.actor.get_transformed_position(); [a.isOpen,x>=$M.x-20,y+a.actor.height<=$M.y+756].join()" true,true,true
js "$U._menu.menu.close()" >/dev/null; mouse 600 400
js "$S.set_int('shelf-height',60); $S.set_string('bar-color','#224466'); $S.set_string('apps-position','left')" >/dev/null; sleep .8; foto monitores-opcoes
afirma 'opcoes valem nas duas' "$B.todas.map(b=>[b.barra.painel.height,!!b.barra.painel.style?.includes('34, 68, 102'),b.barra.esquerda.contains(b.apps)].join()).join(';')" '60,true,true;60,true,true'
js "['shelf-height','bar-color','apps-position'].forEach(c=>$S.reset(c))" >/dev/null; sleep .5
js 'Main.overview.show()' >/dev/null; sleep 1; foto monitores-visao; js 'Main.overview.hide()' >/dev/null; sleep .8
# tirar e recolocar o monitor
js "global.mons=$LM.monitors; let i=$LM.primaryIndex; global.pi=i; $LM.monitors=[global.mons[i]]; $LM.primaryIndex=0; $LM.emit('monitors-changed'); 1" >/dev/null; sleep .8
afirma 'monitor desligado leva a barra junto' "[$X.length,global.stage.get_n_children()>0,$LM._trackedActors.filter(t=>t.actor.name==='chromeosBarraExtra').length].join()" 0,true,0
js "$LM.monitors=global.mons; $LM.primaryIndex=global.pi; $LM.emit('monitors-changed'); 1" >/dev/null; sleep 1
afirma 'religado, ela volta' "[$X.length,$U.apps._box.get_n_children()>0].join()" 1,true
js "$U.launcher.painel.menu.open(); $LM.emit('monitors-changed'); 1" >/dev/null; sleep .8; afirma 'mudar monitores com o launcher aberto' "[$X.length,Main.modalCount].join()" 1,0
js "$S.set_boolean('all-monitors',false)" >/dev/null; sleep .6
afirma 'opcao desligada: so a principal' "[$X.length,$LM.getWorkAreaForMonitor(1-$LM.primaryIndex).height].join()" 0,800
afirma 'e a janela minimiza para a principal' "let [ok,r]=$J.get_icon_geometry(); let m=$LM.primaryMonitor; [ok,r.x>=m.x&&r.x<m.x+m.width&&r.y>=m.y+m.height-48].join()" true,true
js "$S.set_boolean('all-monitors',true)" >/dev/null; sleep .6
js "$EXT.disable(); 1" >/dev/null; sleep .8
afirma 'desativar tira tudo' "[$LM._trackedActors.filter(t=>t.actor.name==='chromeosBarraExtra').length,$LM.getWorkAreaForMonitor(1-$LM.primaryIndex).height].join()" 0,800
js "$EXT.enable(); 1" >/dev/null; sleep 1; afirma 'e ativar traz de volta' "$X.length" 1
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep 1
afirma 'uma dock centralizada por monitor' "$B.todas.every(b=>{let d=b.barra.painel,m=b.barra.monitor; return b.barra.flutuante && Math.abs(d.get_transformed_position()[0]+d.width/2-m.x-m.width/2)<2})" true
js "$U.launcher.painel.alternar()" >/dev/null; sleep .8
afirma 'grade dentro do segundo monitor' "let a=$U.launcher.painel._conteudo; let [x,y]=a.get_transformed_position(); x>=$M.x && x+a.width<=$M.x+$M.width && y>=$M.y && y+a.height<=$M.y+$M.height-74" true
js "$S.reset('shelf-layout')" >/dev/null; sleep 1
afirma 'trocar de tema fecha grade' "Main.modalCount" 0
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
