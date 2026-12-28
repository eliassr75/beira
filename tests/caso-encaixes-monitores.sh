. "$RAIZ/tests/encaixes-comum.sh"
# O segundo monitor (800x1280) fica em pé, à direita do principal.
LM=Main.layoutManager; M="$LM.monitors[1]"; G="$N._sugestao"
afirma 'segundo monitor em pe' "[$LM.monitors.length,$LM.primaryIndex,$M.width<$M.height].join()" 2,0,true
read -r mx my alt <<<"$(val "[$M.x,$M.y,$LM.getWorkAreaForMonitor(1).height].join(' ')")"
solto "$um" 300; pega "$um"; mouse $((px+30)) $((py+90)); mouse $((mx+400)) $((my+300)); mouse $((mx+400)) $((my+120)); mouse $((mx+400)) $((my+34)); sleep .3
afirma 'painel aparece no monitor do mouse, com divisoes deitadas' "let r=$N._painel.ator; [$N._painel.monitor,r.x>=$mx,$CEL[0].ator.accessible_name].join()" '1,true,Metade de cima'
read -r cx cy <<<"$(centro "$CEL[1].ator")"; mouse "$cx" "$cy"; sleep .3; foto encaixes-em-pe; solta
fica 'encaixa na metade de baixo dele' "$um" "$mx,$((my+alt/2)),800,$((alt-alt/2))"
# flutuante, menor que a tela em qualquer monitor
js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; js "$CEL.at(-1).ator.emit('clicked',1)" >/dev/null; sleep .8
afirma 'flutuante fica no mesmo monitor' "let r=$um.get_frame_rect(); [$um.get_monitor(),$um.is_above(),r.x>=$mx,r.x+r.width<=$mx+800,r.y+r.height<=$my+$alt].join()" 1,true,true,true,true
js "let m=Main.sessionMode, v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1
if [ "$LOJA" = 1 ]; then
# No pacote do site, o que a barra sabia da janela se perde: ela não pode ficar presa por cima.
afirma 'bloquear a tela solta a janela flutuante' "$um.is_above()" false
else
afirma 'bloquear a tela mantem a janela flutuando' "$um.is_above()" true
js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; js "$CEL.at(-1).ator.emit('clicked',1)" >/dev/null; sleep .8
afirma 'e escolher de novo ainda desfaz' "$um.is_above()" false
fi
js "$um.minimize()" >/dev/null
# quatro cantos, um atrás do outro
js "$S.set_boolean('snap-suggestions',true)" >/dev/null; janela org.cros.Tres 2; sleep 2.5
tres0="$W.find(w=>w.title==='org.cros.Tres 0')"; tres1="$W.find(w=>w.title==='org.cros.Tres 1')"
js "$um.unminimize()" >/dev/null; for j in "$um" "$tres0" "$tres1" "$dois"; do js "$j.move_to_monitor(0); 1" >/dev/null; solto "$j" 500; done
js "$dois.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; js "$CEL[6].ator.emit('clicked',1)" >/dev/null; sleep 1.2; foto encaixes-cantos
afirma 'cantos: sugere as outras tres' "$G.cartoes.length" 3
tecla Return; sleep 1.2; afirma 'depois duas' "$G.cartoes.length" 2; tecla Return; sleep 1.2; afirma 'depois uma' "$G.cartoes.length" 1; tecla Return; sleep 1.2
afirma 'as quatro cobrem a tela, sem sobra' "[!!$G,Main.modalCount,[$um,$dois,$tres0,$tres1].map(w=>{let r=w.get_frame_rect();return [r.x,r.y,r.width,r.height].join()}).sort().join(' ')].join(';')" 'false;0;0,0,960,516 0,516,960,516 960,0,960,516 960,516,960,516'
foto encaixes-cantos-fim
js "$um.activate(global.get_current_time())" >/dev/null; sleep .3; tecla Super_L z; js "$LM.emit('monitors-changed'); 1" >/dev/null; sleep .6; afirma 'mudar os monitores fecha o painel' "[!!$N._painel,Main.modalCount].join()" false,0
sem_erros
