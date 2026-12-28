S="$EXT._settings"; O='Main.osdWindowManager._osdWindows[0]'; H="$O._hbox"
mostrar(){ js "Main.osdWindowManager.showAll(imports.gi.Gio.Icon.new_for_string('audio-volume-high-symbolic'),null,0.6,1); 1" >/dev/null; sleep .4; }
# O indicador some sozinho em 1,5 s: com o computador ocupado, a medida podia chegar depois.
# Só mede de novo se ele já sumiu; visível e fora do lugar continua sendo falha.
visivel(){ for _ in $(seq 8); do mostrar; V=$(val "let r=($2); $O.visible&&$O.mapped?r:'sumiu'"); [ "$V" = sumiu ] || break; echo '      ja tinha sumido'; done
    if [ "$V" = "$3" ]; then echo "ok    $1"; else echo "FALHA $1: obtido [$V], esperado [$3]"; FALHAS=$((FALHAS+1)); fi; }
LUGAR="(()=>{let [,y]=$H.get_transformed_position(); return Math.round(Main.layoutManager.panelBox.y-y-$H.height)})()"
CENTRO="(()=>{let [x]=$H.get_transformed_position(); return Math.abs(x+$H.width/2-960)<=1})()"
visivel 'logo acima da barra' "$LUGAR" 16; visivel 'centrado' "$CENTRO" true; mostrar; foto indicador
js "$S.set_int('shelf-height',72); 1" >/dev/null; sleep .6; visivel 'acompanha a altura da barra' "$LUGAR" 16
js "$S.reset('shelf-height'); Main.layoutManager.emit('monitors-changed'); 1" >/dev/null; sleep .6; visivel 'continua apos mudar os monitores' "$LUGAR" 16
js "$EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar devolve o lugar' "$H.style" null
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
