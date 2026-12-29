M="$EXT._mesas"; S="$EXT._settings"; W=global.workspace_manager; R="$EXT._reabridor"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
for n in Um Dois; do printf '[Desktop Entry]\nType=Application\nName=App %s\nIcon=applications-graphics\nExec=env GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m %s/tests/janela.js org.cros.%s 1\n' $n "$RAIZ" $n >"$XDG_DATA_HOME/applications/org.cros.$n.desktop"; done
A="n=>imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop')"
espera 'apps de teste conhecidos' "['Um','Dois'].every(n=>($A)(n))" true
js "$S.set_boolean('named-desks',true); 1" >/dev/null; sleep .6
js "$M._gravar(['Trabalho']); while($W.n_workspaces>1) $M._apagar(1); $M._botao.menu.open(); 1" >/dev/null; sleep .6
afirma 'mesa vazia: nada a salvar' "$M._salvas.visible" false; js "$M._botao.menu.close(); 1" >/dev/null
js "($A)('Um').activate(); ($A)('Dois').activate(); 1" >/dev/null
J="global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith('org.cros'))"; espera 'duas janelas' "$J.length" 2; sleep .8
js "const w=t=>$J.find(w=>w.title===t+' 0'); w('org.cros.Um').move_resize_frame(false,0,0,960,1032); w('org.cros.Dois').move_resize_frame(false,1000,100,700,500); 1" >/dev/null; sleep .8
MAPA="$J.map(w=>{let r=w.get_frame_rect();return [w.title.slice(9),w.get_workspace().index(),r.x,r.y,r.width,r.height].join(':')}).sort().join(' ')"
afirma 'arrumacao de partida' "$MAPA" 'Dois 0:0:1000:100:700:500 Um 0:0:0:0:960:1032'
js "$M._botao.menu.open(); 1" >/dev/null; sleep .6; js "$M._salvas.get_first_child().emit('clicked',1); 1" >/dev/null; sleep .4; foto mesas-salvas
afirma 'salva com o nome e os apps' "let [m]=$M._guardadas; [$M._guardadas.length,m.nome,m.janelas.map(j=>j.app).sort().join('+')].join()" '1,Trabalho,org.cros.Dois.desktop+org.cros.Um.desktop'
afirma 'nao guarda titulos' "$S.get_string('saved-desks').includes('org.cros.Um 0')" false
js "$M._salvas.get_first_child().emit('clicked',1); 1" >/dev/null; sleep .3; afirma 'salvar de novo atualiza' "$M._guardadas.length" 1
abrir(){ js "$M._botao.menu.open(); 1" >/dev/null; sleep .5; js "$M._salvas.get_last_child().get_first_child().emit('clicked',1); 1" >/dev/null; sleep .3; }
js "$J.find(w=>w.title==='org.cros.Dois 0').delete(global.get_current_time()); 1" >/dev/null; espera 'fechou uma' "$J.length" 1; sleep .5
abrir; espera 'na mesma mesa, abre so a que falta' "$MAPA" 'Dois 0:0:1000:100:700:500 Um 0:0:0:0:960:1032'; espera 'terminou' "$R.vagas.length" 0
js "$J.forEach(w=>w.delete(global.get_current_time())); $M._gravar(['Outra']); 1" >/dev/null; espera 'tudo fechado' "$J.length" 0; sleep .5
abrir; espera 'sem a mesa, cria outra com o nome e tudo no lugar' "$MAPA" 'Dois 0:1:1000:100:700:500 Um 0:1:0:0:960:1032'
espera 'e vai para ela' "[$W.get_active_workspace_index(),$M._nomes.join('+'),$R.vagas.length].join()" '1,Outra+Trabalho,0'
# app de uma janela só, aberto em outra mesa
js "$J.find(w=>w.title==='org.cros.Um 0').change_workspace_by_index(0,false); 1" >/dev/null; sleep .5
js "const a=($A)('Um'); a.can_open_new_window=()=>false; $R._trazer(a,1); 1" >/dev/null; afirma 'sem lugar esperando, nao mexe na janela' "$J.find(w=>w.title==='org.cros.Um 0').get_workspace().index()" 0
js "global.cw=imports.gi.Shell.App.prototype.can_open_new_window; imports.gi.Shell.App.prototype.can_open_new_window=()=>false; 1" >/dev/null
abrir; espera 'traz a janela do app que so tem uma' "$MAPA" 'Dois 0:1:1000:100:700:500 Um 0:1:0:0:960:1032'; js "imports.gi.Shell.App.prototype.can_open_new_window=global.cw; 1" >/dev/null
js "$R.vagas=[{app:'x'}]; 1" >/dev/null; abrir; afirma 'com outra reabertura em curso, avisa' "Main.messageTray.getSources().flatMap(s=>s.notifications).some(n=>n.title.startsWith('Outros apps'))" true; js "$R.vagas=[]; 1" >/dev/null
js "$S.set_string('saved-desks',JSON.stringify([{nome:'Sumiu',janelas:[{app:'nao-existe.desktop',mesa:0,monitor:0,x:0,y:0,largura:1,altura:1}]}])); 1" >/dev/null; sleep .3; abrir; sleep .5; afirma 'app desinstalado nao trava' "$R.vagas.length" 0
js "$M._botao.menu.open(); 1" >/dev/null; sleep .5; js "$M._salvas.get_last_child().get_last_child().emit('clicked',1); 1" >/dev/null; sleep .3; afirma 'esquecer' "$M._guardadas.length" 0
pkill -P $PID -f tests/janela.js
if grep -nE "$UUID|already disposed|JS ERROR|barlevel" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
