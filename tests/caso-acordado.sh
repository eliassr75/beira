A="$EXT._acordado"; Q=Main.panel.statusArea.quickSettings; P="$SAIDA/pedidos.txt"; C='new imports.gi.Gio.Settings({schema_id:"org.gnome.settings-daemon.plugins.color"})'
pedidos(){ local o; o=$(tr '\n' ',' <"$P"); if [ "$o" = "$2" ]; then echo "ok    $1"; else echo "FALHA $1: obtido [$o], esperado [$2]"; FALHAS=$((FALHAS+1)); fi; }
EST="[$A._bloco.checked,$A._bloco.subtitle,$A._indicador.icone.visible].join()"
js "$A.iniciar(30); 1" >/dev/null; sleep .8
afirma 'sem gerente de sessao: avisa e nao finge' "[$A._bloco.checked,Main.messageTray.getSources().flatMap(s=>s.notifications).some(n=>n.title.startsWith('Não foi possível'))].join()" false,true
gjs -m "$RAIZ/tests/sessao-falsa.js" >"$P" & FALSO=$!; sleep 1
afirma 'comeca desligado' "$EST" 'false,,false'
js "$A._bloco.emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'clicar liga ate desligar' "$EST" 'true,Até desligar,true'
pedidos 'pede para nao suspender nem apagar' 'segura 7 12,'
js "$A.iniciar(60); 1" >/dev/null; sleep .5; afirma 'com tempo' "$EST" 'true,Faltam 1 h,true'; pedidos 'mudar o tempo nao pede de novo' 'segura 7 12,'
js "$Q.menu.open(); $A._bloco.menu.open(); 1" >/dev/null; sleep 1; foto acordado; js "$Q.menu.close(); 1" >/dev/null; sleep .5
js "let m=Main.sessionMode,v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1.2
afirma 'depois de bloquear, continua' "$EST" 'true,Faltam 1 h,true'; pedidos 'bloqueada, a tela pode apagar' 'segura 7 12,solta 7,segura 8 12,'
js "$A.iniciar(1/30); 1" >/dev/null; sleep 3; afirma 'no fim do tempo, desliga' "$EST" 'false,,false'; pedidos 'e devolve' 'segura 7 12,solta 7,segura 8 12,solta 8,'
js "$A.iniciar(30); $A.parar(); 1" >/dev/null; sleep .8; pedidos 'desligar antes da resposta tambem devolve' 'segura 7 12,solta 7,segura 8 12,solta 8,segura 9 12,solta 9,'
js "$A.iniciar(30); 1" >/dev/null; sleep .5; js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'desativar a barra desliga' "$EST" 'false,,false'
kill $FALSO
# luz noturna
L="$EXT._luz"; B="$L._bloco"; O="$Q._nightLight.quickSettingsItems[0]"
js "$B.visible=true; 1" >/dev/null
afirma 'um botao so de luz noturna, no lugar do original' "let f=$Q.menu._grid.get_children(); [$O.visible,f.indexOf($B)===f.indexOf($O)-1].join()" false,true
js "$O.visible=true; 1" >/dev/null; afirma 'o original nao volta sozinho' "$O.visible" false
js "$B.checked=true; 1" >/dev/null; sleep .3; afirma 'liga a do sistema e diz quando comeca' "[$C.get_boolean('night-light-enabled'),$B.subtitle].join()" 'true,Ao anoitecer'
js "$C.set_boolean('night-light-schedule-automatic',false); $C.set_double('night-light-schedule-from',21.5); 1" >/dev/null; sleep .3; afirma 'com horario marcado' "$B.subtitle" 'Às 21h30'
js "$B.intensidade.value=1; 1" >/dev/null; sleep .3; afirma 'intensidade muda a temperatura' "$C.get_uint('night-light-temperature')" 1700
js "$C.set_uint('night-light-temperature',4700); 1" >/dev/null; sleep .3; afirma 'e acompanha as Configuracoes' "$B.intensidade.value" 0
js "$C.set_uint('night-light-temperature',3200); $Q.menu.open(); $B.menu.open(); 1" >/dev/null; sleep 1; foto luz; js "$Q.menu.close(); 1" >/dev/null; sleep .4
js "global.o=$O; $EXT.disable(); 1" >/dev/null; sleep .4; afirma 'desativar devolve o original' "global.o.visible===global.backend.get_monitor_manager().night_light_supported" true
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
