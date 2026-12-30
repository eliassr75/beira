S="$EXT._settings"; C="$EXT._central"; Q=Main.panel.statusArea.quickSettings; GR="$Q.menu._grid"
ordem(){ echo "(()=>{const f=$GR.get_children(); return [$1].map(i=>f.indexOf(i)).every((v,i,a)=>v>=0&&(!i||v>a[i-1]))})()"; }
js "global.antes=$GR.get_children(); 1" >/dev/null
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
afirma 'ordem de fabrica' "$(ordem "$EXT._foco._bloco,$Q._brightness.quickSettingsItems[0],$Q._volumeOutput.quickSettingsItems[0],$C._midia.ator,$Q._darkMode.quickSettingsItems[0]")" true
afirma 'sem musica, sem modulo' "$C._midia.ator.visible" false
gjs -m "$RAIZ/tests/tocador.js" >/dev/null 2>&1 & TOC=$!
for _ in $(seq 20); do [ "$(val "$C._midia.ator.visible")" = true ] && break; sleep .3; done
afirma 'mostra a musica' "[$C._midia._titulo.text,$C._midia._artista.text].join()" 'Faixa 1,Banda de Teste'
js "$Q.menu.open(); 1" >/dev/null; sleep .8; foto central
afirma 'modulos dentro da tela' "(()=>{const [x,y]=$GR.get_transformed_position(); return x>0&&x+$GR.width<=1920&&y>=32&&y+$GR.height<=1080})()" true
afirma 'nenhum buraco antes do fim' "(()=>{const l=$GR.layout_manager; const r=l._getRows($GR).map(x=>x.reduce((s,c)=>s+l._getColSpan($GR,c),0)); return r.slice(0,-1).every(n=>n===2)})()" true
afirma 'botao e seta formam uma peca' "(()=>{const b=$Q._network.quickSettingsItems.concat($EXT._foco._bloco).find(i=>i.mapped&&i.has_style_class_name('quick-toggle-has-menu')); const n=b.get_first_child().get_first_child()?.get_theme_node?b.get_first_child():b; const achar=(a,c)=>a.has_style_class_name?.(c)?a:a.get_children().map(f=>achar(f,c)).find(f=>f); const e=achar(b.get_first_child(),'quick-toggle').get_theme_node(), s=achar(b,'quick-toggle-menu-button').get_theme_node(); return [e.get_border_radius(1),e.get_border_radius(0)>0,s.get_border_radius(0),s.get_border_radius(1)>0].join()})()" 0,true,0,true
js "$C._midia._proxima.emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'proxima' "$C._midia._titulo.text" 'Faixa 2'
js "$C._midia._tocar.emit('clicked',1); 1" >/dev/null; sleep .6
afirma 'pausa' "[$C._midia._tocar.child.icon_name,$C._midia._anterior.reactive].join()" media-playback-start-symbolic,false
js "$Q.menu.close(); $S.set_strv('control-order',['darkMode','media','inexistente']); 1" >/dev/null; sleep .5
afirma 'ordem escolhida' "$(ordem "$Q._darkMode.quickSettingsItems[0],$C._midia.ator,$EXT._foco._bloco")" true
js "$S.set_strv('control-hidden',['volumeOutput','focus']); 1" >/dev/null; sleep .4
afirma 'esconde da central' "[$Q._volumeOutput.quickSettingsItems[0],$EXT._foco._bloco].map(i=>i.get_parent()===null).join()" true,true
js "$S.reset('control-hidden'); 1" >/dev/null; sleep .4
afirma 'volta com a largura certa' "$GR.layout_manager.get_child_meta($GR,$Q._volumeOutput.quickSettingsItems[0]).columnSpan" 2
js "$S.set_strv('control-pinned',['darkMode','focus','media','volumeOutput']); 1" >/dev/null; sleep .5; foto fixos
F(){ echo "$C._fixos.find(f=>f.id==='$1').botao"; }
afirma 'fixados na ordem' "Main.panel._rightBox.get_children().slice(0,4).map(b=>b.accessible_name).join()" 'Estilo escuro,Modo foco,Tocando agora,Som'
A=$(val "$Q._darkMode.quickSettingsItems[0].checked"); js "$(F darkMode).emit('clicked',1); 1" >/dev/null; sleep 1.2
afirma 'atalho muda o estilo uma vez' "$Q._darkMode.quickSettingsItems[0].checked" $([ "$A" = true ] && echo false || echo true)
js "$(F darkMode).emit('clicked',1); $(F focus).emit('clicked',1); 1" >/dev/null; sleep 1
afirma 'foco pelo painel acende' "[$EXT._foco._bloco.checked,$(F focus).has_style_class_name('aceso')].join()" true,true
js "$(F focus).emit('clicked',1); $(F media).emit('clicked',1); 1" >/dev/null; sleep .6
afirma 'foco apaga e musica toca' "[$EXT._foco._bloco.checked,$(F focus).has_style_class_name('aceso'),$C._midia._tocar.child.icon_name].join()" false,false,media-playback-pause-symbolic
js "$(F volumeOutput).emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'som abre a central' "$Q.menu.isOpen" true; js "$Q.menu.close(); 1" >/dev/null
kill $TOC; sleep .8; afirma 'tocador fechou, modulo some' "[$C._midia.ator.visible,$(F media).visible].join()" false,false
# notificacoes no topo direito
AV="Main.panel.statusArea.dateMenu"; L="$AV._messageList._messageView"
js "let MT=imports.gi; const s=Main.messageTray; for (const t of ['um','dois','tres']) Main.notify(t,'corpo '+t); 1" >/dev/null; sleep 1
afirma 'aviso no topo direito' "(()=>{const b=Main.messageTray._bannerBin.get_parent(); const n=Main.messageTray._banner; if(!n) return 'sem aviso'; const [x,y]=n.get_transformed_position(); return x>960&&y<540})()" true
js "$AV.menu.open(); 1" >/dev/null; sleep .8; foto avisos
afirma 'central de avisos no topo direito' "(()=>{const [x,y]=$L.get_transformed_position(); return x>700&&y<540&&!$L.empty})()" true
G="[...$L._notificationSourceToGroup.values()][0]"
js "$G.emit('expand-toggle-requested'); 1" >/dev/null; sleep .9; foto avisos-abertos; afirma 'o grupo expande' "[!!$L.expandedGroup,Main.messageTray.getSources().reduce((n,s)=>n+s.count,0)].join()" true,3
js "Main.messageTray.getSources()[0].notifications[0].destroy(); 1" >/dev/null; sleep .6; afirma 'descarta so um' "Main.messageTray.getSources().reduce((n,s)=>n+s.count,0)" 2
js "$EXT._foco._bloco.checked||$EXT._foco._bloco.emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'estado de foco a vista' "$EXT._foco._botao.visible" true; js "$EXT._foco._bloco.emit('clicked',1); 1" >/dev/null; sleep .4
# Limpar com um grupo aberto gera erros no próprio GNOME.
js "$L.collapse(); 1" >/dev/null; sleep .8; js "$L.clear(); 1" >/dev/null; sleep 1; afirma 'descarta todas' "$L.empty" true
js "$AV.menu.close(); $S.set_strv('control-hidden',['brightness']); 1" >/dev/null; sleep .4
js "$S.set_string('shelf-layout','chromeos'); 1" >/dev/null; sleep 1
afirma 'ChromeOS volta a ordem do GNOME' "$GR.get_children().every((c,i)=>c===global.antes[i])&&global.antes.length===$GR.get_n_children()" true
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep .8; js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1
afirma 'religar mantem os fixados' "$C._fixos.length" 4
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
js "$S.set_string('shelf-layout','chromeos'); 1" >/dev/null; sleep .8
afirma 'devolve a grade do GNOME' "Object.hasOwn($GR.layout_manager,'_getRows')" false
