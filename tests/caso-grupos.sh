U="$EXT._grupos"; R="$EXT._reabridor"; N="$EXT._barras.principal.launcher._painel"; G2="$N._secaoGrupos"; ARQ="$XDG_DATA_HOME/chromeos-shelf/grupos.json"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
for n in Um Dois Tres; do printf '[Desktop Entry]\nType=Application\nName=App %s\nIcon=applications-graphics\nExec=env GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m %s/tests/janela.js org.cros.%s %s\n' $n "$RAIZ" $n "$([ $n = Um ] && echo 2 || echo 1)" >"$XDG_DATA_HOME/applications/org.cros.$n.desktop"; done
espera 'apps de teste conhecidos' "['Um','Dois','Tres'].every(n=>imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop'))" true
$G org.gnome.mutter dynamic-workspaces false; $G org.gnome.desktop.wm.preferences num-workspaces 3; sleep .5
js 'const C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
tecla(){ for k in "$@"; do js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; sleep .1; done; }
filho(){ echo "$G2.ator.get_children()[$1]"; }
J="global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith('org.cros'))"
MAPA="$J.map(w=>{let r=w.get_frame_rect();return [w.title.slice(9),w.get_workspace().index(),w.is_maximized(),w.minimized,...(w.is_maximized()||w.minimized?[]:[r.x,r.y,r.width,r.height])].join(':')}).sort().join(' ')"
js "$N.menu.open(); 1" >/dev/null; sleep .6; js "$(filho 1).emit('clicked',1); 1" >/dev/null; sleep .6
afirma 'sem janelas, explica em vez de criar' "[$U.lista.length,$N.menu.isOpen].join()" 0,false
js "for (const n of ['Um','Dois']) imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop').activate(); 1" >/dev/null
espera 'tres janelas' "$J.length" 3; sleep .8
js "const w=t=>$J.find(w=>w.title===t); w('org.cros.Um 0').move_resize_frame(false,0,0,960,1032); w('org.cros.Um 1').move_resize_frame(false,960,100,700,500); w('org.cros.Dois 0').maximize(); 1" >/dev/null; sleep .8
ESPERADO='Dois 0:0:true:false Um 0:0:false:false:0:0:960:1032 Um 1:0:false:false:960:100:700:500'
afirma 'arrumacao de partida' "$MAPA" "$ESPERADO"
js "$N.menu.open(); 1" >/dev/null; sleep .8; js "$(filho 1).emit('clicked',1); 1" >/dev/null; sleep .5
afirma 'guarda e pede o nome' "[$U.lista.length,$U.lista[0].janelas.length,$G2.editando].join()" 1,3,true
tecla T r a b; sleep .2; afirma 'digitar vai para o nome, e nao para a busca' "[$(filho 1).text,$N._busca.text].join('|')" 'Trab|'
tecla Return; sleep .4; afirma 'Enter grava o nome' "[$U.lista[0].nome,$G2.editando,$N.menu.isOpen].join()" Trab,false,true; foto grupos
[ "$(stat -c %a "$(dirname "$ARQ")")" = 700 ] && grep -q '"nome":"Trab"' "$ARQ" && ! grep -q 'org.cros.Um 0' "$ARQ" && echo 'ok    gravado, sem titulos' || { echo 'FALHA gravado, sem titulos'; FALHAS=$((FALHAS+1)); }
js "$(filho 1).get_children()[1].emit('clicked',1); 1" >/dev/null; sleep .3; tecla x Escape; sleep .3
afirma 'Esc cancela so o nome' "[$U.lista[0].nome,$G2.editando,$N.menu.isOpen].join()" Trab,false,true
js "$(filho 1).get_children()[3].emit('clicked',1); 1" >/dev/null; sleep .2; foto apagar; afirma 'apagar pergunta antes' "[$U.lista.length,$(filho 1).get_children()[3].child.text].join()" '1,Apagar?'
js "$N.menu.close(); 1" >/dev/null; sleep .5; js "$N.menu.open(); 1" >/dev/null; sleep .5; afirma 'fechar esquece a pergunta' "$(filho 1).get_children()[3].child.icon_name" user-trash-symbolic
js "$N._busca.set_text('tra'); 1" >/dev/null; sleep .4; afirma 'a busca acha o grupo primeiro' "$N._resultados[0].label_actor.text" Trab; foto grupo-busca; js "$N.menu.close(); 1" >/dev/null
# janelas fora do lugar: arruma sem abrir de novo
js "$J.forEach(w=>{w.unmaximize(); w.move_resize_frame(false,300,300,500,300)}); $J[0].minimize(); 1" >/dev/null; sleep .8
js "$U.abrir($U.lista[0]); 1" >/dev/null; espera 'com tudo aberto, so arruma' "$MAPA" "$ESPERADO"
# tudo fechado, noutra mesa
js "$J.forEach(w=>w.delete(global.get_current_time())); 1" >/dev/null; espera 'fechou tudo' "$J.length" 0
js "global.workspace_manager.get_workspace_by_index(1).activate(global.get_current_time()); 1" >/dev/null; sleep .8
js "$U.abrir($U.lista[0]); 1" >/dev/null; espera 'abre tudo no lugar, na mesa atual' "$MAPA" 'Dois 0:1:true:false Um 0:1:false:false:0:0:960:1032 Um 1:1:false:false:960:100:700:500'
espera 'e termina' "$R.vagas.length" 0; foto grupo-aberto
js "$EXT._grupos.lista[0].janelas.push({...$EXT._grupos.lista[0].janelas[0],app:'nao-existe.desktop'}); $U.abrir($U.lista[0]); 1" >/dev/null; sleep 1
afirma 'app desinstalado: avisa qual' "Main.messageTray.getSources().flatMap(s=>s.notifications).some(n=>n.body?.includes('nao-existe'))" true
js "$N.menu.open(); 1" >/dev/null; sleep .5; js "let b=$(filho 1).get_children()[3]; b.emit('clicked',1); b.emit('clicked',1); 1" >/dev/null; sleep .3; afirma 'o segundo clique apaga' "$U.lista.length" 0
js "$N.menu.close(); 1" >/dev/null; echo '{quebrado' >"$ARQ"; js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1
[ -e "$ARQ.invalido" ] && echo 'ok    arquivo ilegivel fica guardado' || { echo 'FALHA arquivo ilegivel fica guardado'; FALHAS=$((FALHAS+1)); }
pkill -P $PID -f tests/janela.js
if grep -nE "$UUID|this.bin is undefined|JS ERROR|Unhandled promise" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
