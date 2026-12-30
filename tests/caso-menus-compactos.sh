. "$RAIZ/tests/menus-app-comum.sh"
espera 'agrupa os seis menus' "[$nomes,$B[0]?.menu.numMenuItems].join()" Menus,6
afirma 'cabe na metade esquerda' 'Main.panel._leftBox.get_preferred_width(-1)[1]<=400' true
abrir 0
tecla Down Right; sleep .4; foto compacto
tecla Return
espera 'salva pelo menu compacto' 'global.display.focus_window.title' Salvo
afirma 'libera o painel' 'Main.modalCount' 0
js "$T._app.get_first_child().text='Editor de desenvolvimento com título muito longo'; $S.set_boolean('clipboard-history',true); $EXT._foco.iniciar(25); 1" >/dev/null
$G org.gnome.desktop.interface text-scaling-factor 1.25
for formato in 12h 24h; do
    $G org.gnome.desktop.interface clock-format "$formato"; sleep .8; foto "barra-$formato"
    afirma "icones dentro da tela $formato" "let q=Main.panel.statusArea.quickSettings; q.get_transformed_position()[0]+q.width<=800 && q._indicators.get_children().filter(i=>i.mapped).every(i=>i.get_transformed_position()[0]+i.width<=800)" true
    afirma "titulo e relogio $formato sem sobreposicao" "let b=$B[0],r=Main.panel._rightBox;let c=Main.panel.statusArea.dateMenu; b.get_transformed_position()[0]+b.width<=c.get_transformed_position()[0] && c.get_transformed_position()[0]+c.width<=r.get_transformed_position()[0] && r.get_transformed_position()[0]+r.width<=800" true
done
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" "$SAIDA/gtk.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
