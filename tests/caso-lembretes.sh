N="$EXT._tarefas"; S="$EXT._settings"; D=Main.panel.statusArea.dateMenu; L="$N._lista.get_children()"; V=imports.gi.GLib.Variant
T="$S.get_value('task-items').deepUnpack().map(t=>(t[0]?'x':'-')+t[1]+':'+(Number(t[2])?'sim':'nao')).join('|')"; AG='Math.floor(Date.now()/1000)'
AV="Main.messageTray.getSources().flatMap(s=>s.notifications).map(n=>n.title).join('|')"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
por(){ js "$S.set_value('task-items',new $V('a(bsx)',[$1])); 1" >/dev/null; sleep .3; }
js "$S.set_value('tasks',new $V('a(bs)',[[false,'Antiga'],[true,'Feita antiga']])); $EXT.disable(); $EXT.enable(); $S.set_boolean('task-list',true); 1" >/dev/null; sleep 1
afirma 'as tarefas da versao anterior continuam' "[$T,$S.get_value('tasks').n_children()].join()" '-Antiga:nao|xFeita antiga:nao,0'
por "[false,'Ligar para a oficina',0],[false,'Pagar a conta de luz',0]"; afirma 'sem lembrete, nao olha o relogio' "$N._relogio===null" true
js "$D.menu.open(); 1" >/dev/null; sleep .8; js "$L[0].get_child_at_index(1).emit('clicked',1); 1" >/dev/null; sleep .3; foto lembrete
afirma 'o reloginho pergunta quando' "[$N._escolha.visible,$N._campo.visible,$N._tirar.visible,$N._horario.contains(global.stage.key_focus)].join()" true,false,false,true
js "$N._horario.text='abc'; $N._horario.clutter_text.activate(); 1" >/dev/null; afirma 'horario sem sentido avisa' "[$N._pergunta.text.startsWith('Não entendi'),$N._escolha.visible].join()" true,true
js "$N._horario.text='23:59'; $N._horario.clutter_text.activate(); 1" >/dev/null; sleep .3; foto lembrete-marcado
afirma 'marca e volta para a lista' "[$T,$N._escolha.visible,$N._relogio!==null].join()" '-Ligar para a oficina:sim|-Pagar a conta de luz:nao,false,true'
afirma 'a linha mostra o horario' "/^(Hoje|Amanhã), 23:59$/.test($L[0].get_first_child().child.get_child_at_index(1).get_child_at_index(1).text)" true
afirma 'o menu nao alarga' "$N._secao.width<=$D._eventsItem.width" true
js "$L[0].get_child_at_index(1).emit('clicked',1); 1" >/dev/null; sleep .2; js "$N._tirar.emit('clicked',1); 1" >/dev/null; sleep .2; afirma 'tirar o lembrete' "$T" '-Ligar para a oficina:nao|-Pagar a conta de luz:nao'
js "$D.menu.close(); 1" >/dev/null; sleep .4
js "$EXT._foco.iniciar(25); 1" >/dev/null; por "[false,'Tomar o remédio',$AG-5]"; sleep 1; foto lembrete-aviso
afirma 'na hora avisa, mesmo no modo foco' "[$AV,Main.messageTray._banner?.notification?.title].join()" 'Tomar o remédio,Tomar o remédio'
js "$EXT._foco.parar(); let m=Main.sessionMode,v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1.2
afirma 'bloquear a tela sem responder: avisa de novo' "[$AV,$T].join()" 'Tomar o remédio,-Tomar o remédio:sim'
js "[...$N._avisos.values()][0].actions[1].activate(); 1" >/dev/null; sleep .5
afirma 'mais 10 minutos' "let l=Number($S.get_value('task-items').deepUnpack()[0][2])-$AG; [l>540&&l<=660,$N._avisos.size].join()" true,0
por "[false,'Tomar o remédio',$AG-5]"; js "[...$N._avisos.values()][0].actions[0].activate(); 1" >/dev/null; sleep .5; afirma 'feita pelo aviso' "[$T,$N._avisos.size,$N._relogio===null].join()" 'xTomar o remédio:nao,0,true'
por "[false,'Fechar',$AG-5]"; js "[...$N._avisos.values()][0].destroy(); 1" >/dev/null; sleep .4; afirma 'fechar o aviso encerra o lembrete' "[$T,$N._avisos.size].join()" '-Fechar:nao,0'
por "[false,'Apagada',$AG-5]"; por ""; afirma 'apagar a tarefa tira o aviso' "[$N._avisos.size,$AV].join()" 0,
por "[false,'No minuto certo',$AG+20]"; afirma 'antes da hora, nada' "$AV" ''; for _ in $(seq 85); do [ "$(val "$N._avisos.size")" = 1 ] && break; sleep 1; done; afirma 'o relogio avisa sozinho' "$AV" 'No minuto certo'
js "$S.set_boolean('task-list',false); 1" >/dev/null; sleep .4; afirma 'desligar a lista guarda o lembrete' "[$AV,$T].join()" ',-No minuto certo:sim'
if grep -nE "$UUID|already disposed|JS ERROR|barlevel" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
