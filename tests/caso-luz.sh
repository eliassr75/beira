Q=Main.panel.statusArea.quickSettings; C='new imports.gi.Gio.Settings({schema_id:"org.gnome.settings-daemon.plugins.color"})'
pedidos(){ local o; o=$(tr '\n' ',' <"$P"); if [ "$o" = "$2" ]; then echo "ok    $1"; else echo "FALHA $1: obtido [$o], esperado [$2]"; FALHAS=$((FALHAS+1)); fi; }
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
# ligar de dia aplica na hora; a hora marcada fica sempre longe de agora
P="$SAIDA/luz.txt"; gjs -m "$RAIZ/tests/luz-falsa.js" >"$P" & FALSO=$!; sleep 1
EST="[$B.checked,$B.subtitle==='Ligada',$B.jaLigada.visible,$B.jaLigada.state].join()"
marcar(){ js "let h=new Date().getHours(); $C.set_boolean('night-light-schedule-automatic',false); $C.set_double('night-light-schedule-to',(h+$2+24)%24); $C.set_double('night-light-schedule-from',(h+$1+24)%24); 1" >/dev/null; sleep .4; }
clicar(){ js "$B.checked=!$B.checked; $B.emit('clicked',1); 1" >/dev/null; sleep .4; }
js "$B.checked=false; 1" >/dev/null; marcar 4 8
js "$B.intensidade.value=.3; 1" >/dev/null; sleep .4; pedidos 'desligada, a intensidade mostra uma amostra' 'previa 5,'
clicar; afirma 'clicar de dia aplica na hora' "$EST" true,true,true,true; pedidos 'e pede ao GNOME' 'previa 5,previa 120,'
js "$B.intensidade.value=.6; 1" >/dev/null; sleep .4; pedidos 'aplicada, a amostra nao a encurta' 'previa 5,previa 120,'
js "$Q.menu.open(); $B.menu.open(); 1" >/dev/null; sleep 1; foto luz-agora; js "$Q.menu.close(); 1" >/dev/null; sleep .4
js "let m=Main.sessionMode,v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'depois de bloquear, continua' "$EST" true,true,true,true
sleep 61; pedidos 'renova antes de acabar' 'previa 5,previa 120,previa 120,previa 120,'
: >"$P"; clicar; afirma 'clicar de novo desliga' "$EST" false,false,false,false; pedidos 'e devolve as cores' 'previa 1,'
: >"$P"; clicar; js "$B.jaLigada.toggle(); 1" >/dev/null; sleep .4; afirma 'da para deixar so no horario' "$EST" true,false,true,false; pedidos 'e solta' 'previa 120,previa 1,'
: >"$P"; js "$B.jaLigada.toggle(); 1" >/dev/null; sleep .4; marcar -2 4; afirma 'na hora marcada, o GNOME assume' "[$B.checked,$B.jaLigada.visible,$L._id].join()" true,false,0; pedidos 'sem segurar mais' 'previa 120,previa 1,'
: >"$P"; clicar; clicar; pedidos 'no horario, ligar e desligar e so do GNOME' ''
marcar 4 8; clicar; clicar; : >"$P"; js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; pedidos 'desativar a barra devolve as cores' 'previa 1,'; kill $FALSO
js "global.o=$O; $EXT.disable(); 1" >/dev/null; sleep .4; afirma 'desativar devolve o original' "global.o.visible===global.backend.get_monitor_manager().night_light_supported" true
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
