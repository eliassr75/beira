S="$EXT._settings"; P="$EXT._palco"; W=global.workspace_manager
T="t=>global.get_window_actors().map(a=>a.meta_window).find(w=>w.title?.startsWith(t))"
j(){ echo "($T)('$1')"; }
VIS="global.get_window_actors().map(a=>a.meta_window).filter(w=>w.title?.startsWith('org.cros')&&!w.minimized).map(w=>w.title.slice(9)).sort().join()"
janela org.cros.Um 1; janela org.cros.Dois 2; sleep 2.5; janela org.cros.Tres 1; sleep 2
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
afirma 'desligado de fabrica' "!!$P._ligado" false
js "$(j org.cros.Um).move_resize_frame(true,20,200,500,400); $(j org.cros.Tres).activate(global.get_current_time()); 1" >/dev/null; sleep .6
js "$S.set_boolean('side-groups',true); 1" >/dev/null; sleep 1.2; foto palco
afirma 'so o grupo em uso na tela' "$VIS" 'Tres 0'
afirma 'tres grupos, quatro janelas' "[$P._grupos.length,$P._grupos.flat().length,$P._botoes.size].join()" 3,4,2
afirma 'reserva a lateral' "Main.layoutManager.getWorkAreaForMonitor(0).x>=176" true
B="[...$P._botoes].find(([g])=>g.some(w=>w.title.startsWith('org.cros.Dois')))[1]"
js "$B.emit('clicked',1); 1" >/dev/null; sleep 1.2
afirma 'clicar traz o grupo inteiro' "$VIS" 'Dois 0,Dois 1'
afirma 'e o foco' "global.display.focus_window?.title.startsWith('org.cros.Dois')" true
js "$(j org.cros.Um).activate(global.get_current_time()); 1" >/dev/null; sleep 1.2
afirma 'ativar pela dock tambem troca' "$VIS" 'Um 0'
js "[...$P._botoes].find(([g])=>g.some(w=>w.title.startsWith('org.cros.Tres')))[1].emit('clicked',3); 1" >/dev/null; sleep 1.2
afirma 'botao direito junta' "[$VIS,$P._grupos.length].join('|')" 'Tres 0,Um 0|2'; foto palco-junto
janela org.cros.Quatro 1; sleep 2.5; js "$(j org.cros.Quatro).activate(global.get_current_time()); 1" >/dev/null; sleep 1.2
afirma 'app novo abre grupo proprio' "[$VIS,$P._grupos.length].join('|')" 'Quatro 0|3'
js "$(j org.cros.Quatro).minimize(); 1" >/dev/null; sleep 1.2
afirma 'minimizada a mao nao vira miniatura' "[...$P._botoes.keys()].flat().some(w=>w.title.startsWith('org.cros.Quatro'))" false
js "global.u=$(j org.cros.Um); 1" >/dev/null
js "$S.set_string('dock-position','left'); 1" >/dev/null; sleep 1; afirma 'dock a esquerda, grupos a direita' "$P._faixa.x>1000" true; js "$S.reset('dock-position'); 1" >/dev/null; sleep .8
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1.5; afirma 'religar mantem um grupo na tela' "$P._grupos.length>=3" true
js "$S.set_boolean('side-groups',false); 1" >/dev/null; sleep 1.2
afirma 'desligar devolve as janelas' "$VIS" 'Dois 0,Dois 1,Tres 0,Um 0'
afirma 'e o lugar de antes' "(r=>[r.x,r.y,r.width,r.height].join())(global.u.get_frame_rect())" 20,200,500,400
afirma 'libera a lateral' "Main.layoutManager.getWorkAreaForMonitor(0).x" 0
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
