S="$EXT._settings"
janela org.cros.Um 1; sleep 2.5
js "$S.set_boolean('snap-suggestions',false); 1" >/dev/null
J="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='org.cros.Um 0')"
R="(r=>[r.x,r.y,r.width,r.height].join())($J.get_frame_rect())"
js "$J.move_resize_frame(true,300,200,500,400); 1" >/dev/null; sleep .6
abrir(){ js "Main.wm._windowMenuManager.showWindowMenuForWindow($J,imports.gi.Meta.WindowMenuType.WM,{x:600,y:210,width:1,height:1}); 1" >/dev/null; sleep .5; }
M="Main.wm._windowMenuManager._manager.activeMenu"; L="$M._getMenuItems().at(-1).menu"
escolher(){ abrir; js "$L.open(); 1" >/dev/null; sleep .4; [ -n "${2:-}" ] && foto "$2"; js "$L._getMenuItems().find(i=>i.label.text==='$1').activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep 1.1; }
abrir; js "$L.open(); 1" >/dev/null; sleep .3
echo "      $(val "$L._getMenuItems().map(i=>i.label.text).join(' | ')")"
afirma 'metades e quartos' "$L._getMenuItems().length" 6
PRIMEIRA=$(val "$L._getMenuItems()[0].label.text"); QUARTO=$(val "$L._getMenuItems()[5].label.text"); js "$M.close(); 1" >/dev/null; sleep .4
A=$(val "(a=>[a.x,a.y,Math.round(a.width/2),a.height].join())(Main.layoutManager.getWorkAreaForMonitor(0))")
escolher "$PRIMEIRA" menu-janela; afirma 'metade' "$R" "$A"
escolher "$QUARTO"; afirma 'quarto' "(a=>{const r=$J.get_frame_rect(); return Math.abs(r.width-a.width/2)<2&&Math.abs(r.height-a.height/2)<2&&r.x>a.x})(Main.layoutManager.getWorkAreaForMonitor(0))" true
escolher 'Voltar ao tamanho de antes'; afirma 'volta ao tamanho de antes' "$R" 300,200,500,400
js "$S.set_boolean('snap-layouts',false); 1" >/dev/null; sleep .3; abrir; afirma 'desligado, o menu e o do GNOME' "$M._getMenuItems().some(i=>i.label?.text==='Encaixar')" false
# O isnan é do próprio menu do GNOME: aparece também com o encaixe desligado.
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | grep -v isnan | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
