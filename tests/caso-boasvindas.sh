V="$EXT._boasVindas"; S="$EXT._settings"; foto boasvindas
afirma 'aparece no primeiro uso' "!!$V._dialogo" true
js "$V._linhas[0].emit('clicked',1); $V._linhas[0].checked=true; 1" >/dev/null; sleep .3; foto boasvindas-ligada
afirma 'liga na hora' "[$S.get_boolean('clipboard-history'),$V._linhas[0].child.get_last_child().state].join()" true,true
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'interrompida, volta' "[!!$V._dialogo,$S.get_boolean('welcome-shown'),$V._linhas[0].checked].join()" true,false,true
js "$V._concluir(); 1" >/dev/null; sleep .6; afirma 'comecar fecha' "[!!$V._dialogo,$S.get_boolean('welcome-shown'),Main.modalCount].join()" false,true,0
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1; afirma 'nao aparece de novo' "!!$V._dialogo" false
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
