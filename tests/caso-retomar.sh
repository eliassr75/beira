R="$EXT._retomar"; S="$EXT._settings"; ARQ="$XDG_STATE_HOME/chromeos-shelf/sessao.json"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
for n in Um Dois Tres; do printf '[Desktop Entry]\nType=Application\nName=App %s\nIcon=applications-graphics\nExec=env GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m %s/tests/janela.js org.cros.%s %s\n' $n "$RAIZ" $n "$([ $n = Um ] && echo 2 || echo 1)" >"$XDG_DATA_HOME/applications/org.cros.$n.desktop"; done
espera 'apps de teste conhecidos' "['Um','Dois','Tres'].every(n=>imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop'))" true
afirma 'primeira vez: nada a oferecer' "$R._aviso===null" true
$G org.gnome.mutter dynamic-workspaces false; $G org.gnome.desktop.wm.preferences num-workspaces 3
js "for (const n of ['Um','Dois','Tres']) imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop').activate(); 1" >/dev/null
J="global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith('org.cros'))"
espera 'quatro janelas' "$J.length" 4; sleep .8
js "const w=t=>$J.find(w=>w.title===t); w('org.cros.Um 0').move_resize_frame(false,0,0,960,1032); w('org.cros.Um 1').move_resize_frame(false,960,100,700,500); w('org.cros.Dois 0').change_workspace_by_index(1,false); w('org.cros.Dois 0').maximize(); w('org.cros.Tres 0').minimize(); 1" >/dev/null; sleep 1
MAPA="$J.map(w=>{let r=w.get_frame_rect();return [w.title.slice(9),w.get_workspace().index(),w.is_maximized(),w.minimized,...(w.is_maximized()||w.minimized?[]:[r.x,r.y,r.width,r.height])].join(':')}).sort().join(' ')"
ESPERADO='Dois 0:1:true:false Tres 0:0:false:true Um 0:0:false:false:0:0:960:1032 Um 1:0:false:false:960:100:700:500'
afirma 'arrumacao de partida' "$MAPA" "$ESPERADO"
# a saída: o GNOME confirma, e só depois os apps se fecham
gdbus emit --session --object-path /org/gnome/SessionManager/EndSessionDialog --signal org.gnome.SessionManager.EndSessionDialog.ConfirmedLogout; sleep .6
[ "$(python3 -c "import json,sys;print(len(json.load(open(sys.argv[1]))['janelas']))" "$ARQ")" = 4 ] && echo 'ok    gravou ao confirmar a saida' || { echo "FALHA gravou ao confirmar a saida: $(cat "$ARQ")"; FALHAS=$((FALHAS+1)); }
grep -q 'org.cros.Um 0' "$ARQ" && { echo 'FALHA titulo gravado'; FALHAS=$((FALHAS+1)); } || echo 'ok    nao grava titulos'
js "$J.forEach(w=>w.delete(global.get_current_time())); 1" >/dev/null; sleep 1; js "$R._agendar(); 1" >/dev/null
afirma 'saindo, nao grava os apps se fechando' "[$J.length,$R._gravarId].join()" 0,0
relogar(){ kill $PID; wait $PID 2>/dev/null; sleep 1; iniciar; pronto; js 'Main.overview.hide()' >/dev/null; sleep 1; }
relogar; espera 'ao entrar, pergunta' "[$R._aviso?.title,...['App Um','App Dois','App Tres'].map(n=>$R._aviso?.body.includes(n))].join('|')" 'Continuar de onde parou?|true|true|true'
foto retomar; afirma 'sem o clique, nada abre' "$J.length" 0
js "$R._aviso.activate(); 1" >/dev/null
espera 'reabriu tudo no lugar' "$MAPA" "$ESPERADO"; foto retomado
afirma 'terminou e voltou a acompanhar' "[$R._reabridor.vagas.length,$R._aviso===null].join()" 0,true
js "$R._gravar(); $S.set_string('resume-apps','always'); 1" >/dev/null; sleep .5
relogar; espera 'sempre: reabre sem perguntar' "$MAPA" "$ESPERADO"; afirma 'sem aviso' "$R._aviso===null" true
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'bloquear a tela nao conta como entrar' "[$R._anteriores.length,$J.length].join()" 0,4
js "$S.set_string('resume-apps','never'); 1" >/dev/null; sleep .5; [ -e "$ARQ" ] && { echo 'FALHA desligado apaga'; FALHAS=$((FALHAS+1)); } || echo 'ok    desligado apaga o que estava guardado'
afirma 'e nao grava mais' "$R._agendar(); $R._gravarId" 0
pkill -P $PID -f tests/janela.js
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
