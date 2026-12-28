S="$EXT._settings"; O='Main.osdWindowManager._osdWindows[0]'; H="$O._hbox"
mostrar(){ js "Main.osdWindowManager.showAll(imports.gi.Gio.Icon.new_for_string('audio-volume-high-symbolic'),null,0.6,1); 1" >/dev/null; sleep .4; }
FOLGA="let [,y]=$H.get_transformed_position(); Math.round(Main.layoutManager.panelBox.y-y-$H.height)"
mostrar; foto indicador; afirma 'logo acima da barra' "$FOLGA" 16
afirma 'centrado' "let [x]=$H.get_transformed_position(); Math.abs(x+$H.width/2-960)<=1" true
js "$S.set_int('shelf-height',72); 1" >/dev/null; sleep .6; mostrar; afirma 'acompanha a altura da barra' "$FOLGA" 16
js "$S.reset('shelf-height'); Main.layoutManager.emit('monitors-changed'); 1" >/dev/null; sleep .6; mostrar; afirma 'continua apos mudar os monitores' "$FOLGA" 16
js "$EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar devolve o lugar' "$H.style" null
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
