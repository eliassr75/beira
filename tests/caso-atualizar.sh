A="$EXT._atualizar"; S="$EXT._settings"; D="$XDG_DATA_HOME/gnome-shell/extensions/$UUID"; F="$D/ferramentas"
afirma 'sem o programa, nao agenda' "$A._id" 0
mkdir -p "$F"; cat >"$F/atualizar.py" <<P
#!/bin/sh
echo "\$1" >>"$F/chamadas"
[ -f "$F/erro" ] && { echo 'sem internet' >&2; exit 1; }
[ "\$1" = procurar ] && cat "$F/nova"; exit 0
P
chmod +x "$F/atualizar.py"; echo 9.9 >"$F/nova"
js "$A._agendar(); 1" >/dev/null; afirma 'com o programa, agenda' "$A._id>0" true
js "$A.procurar().catch(logError); 1" >/dev/null; sleep 1.2; foto atualizar
afirma 'avisa a versao nova' "$A._aviso?.title" 'Beira 9.9 disponível'
afirma 'so procurou' "imports.byteArray.toString(imports.gi.GLib.file_get_contents('$F/chamadas')[1]).trim()" procurar
js "$A._aviso.destroy(); $A.procurar().catch(logError); 1" >/dev/null; sleep 1; afirma 'avisa uma vez so' "$A._aviso" null
js "$A.instalar(); 1" >/dev/null; sleep 1; afirma 'instalada: pede para sair' "$A._aviso?.title" 'Beira atualizada'
touch "$F/erro"; js "$A.instalar(); 1" >/dev/null; sleep 1; afirma 'erro explicado' "[$A._aviso?.title,$A._aviso?.body].join('|')" 'Não foi possível atualizar a Beira|sem internet'
js "$S.set_boolean('update-check',false); 1" >/dev/null; afirma 'opcao desligada nao procura' "$A._id" 0
js "$S.reset('update-check'); 1" >/dev/null; rm "$F/erro"; js "$A.procurar().catch(()=>{}); $EXT.disable(); 1" >/dev/null; sleep .8
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
