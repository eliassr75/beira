# Um monitor a 100% e outro a 200%, como notebook e tela externa.
S="$EXT._settings"; LM=Main.layoutManager
janela org.cros.Um 1; sleep 2.5
js "$S.set_string('shelf-layout','macos'); $S.set_boolean('all-monitors',true); 1" >/dev/null; sleep 1
python3 "$RAIZ/tests/escala.py" 1 2 | sed 's/^/      /'; sleep 1.5
J="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='org.cros.Um 0')"
DOCAS="[$EXT._barras.principal,...$EXT._barras._extras].map(b=>b.barra)"
afirma 'uma dock por tela, cada uma dentro da sua' "$DOCAS.map(d=>{const m=$LM.monitors[d.indice],[x,y]=d.painel.get_transformed_position(); return x>=m.x&&y>=m.y&&x+d.painel.width<=m.x+m.width&&y+d.painel.height<=m.y+m.height}).join()" true,true
afirma 'desfoque so na de 100%' "$DOCAS.map(d=>!!d.fundo.get_effect('beira-vidro')).join()" true,false
for i in 0 1; do
    js "$J.move_to_monitor($i); 1" >/dev/null; sleep .7
    js "global.r=$J.get_frame_rect().copy(); $J.set_maximize_flags?.(3)??$J.maximize(3); 1" >/dev/null; sleep 1
    afirma "maximizar na tela $i respeita painel e dock" "(r=>{const a=$LM.getWorkAreaForMonitor($i); return $J.is_maximized()&&r.x>=a.x&&r.y>=a.y&&r.x+r.width<=a.x+a.width&&r.y+r.height<=a.y+a.height})($J.get_frame_rect())" true
    js "$J.set_unmaximize_flags?.(3)??$J.unmaximize(3); 1" >/dev/null; sleep .9
    afirma "e volta ao tamanho na tela $i" "(r=>[r.width===global.r.width,r.height===global.r.height].join())($J.get_frame_rect())" true,true
    js "$J.make_fullscreen(); 1" >/dev/null; sleep 1
    afirma "tela cheia cobre a tela $i e esconde a dock" "(r=>{const m=$LM.monitors[$i]; return [r.width===m.width&&r.height===m.height,$DOCAS.find(d=>d.indice===$i).painel.is_mapped?.()??$DOCAS.find(d=>d.indice===$i).painel.mapped].join()})($J.get_frame_rect())" true,false
    foto "cheia-$i"; js "$J.unmake_fullscreen(); 1" >/dev/null; sleep .8
done
# Trocar as escalas simula reconectar com outra configuração.
python3 "$RAIZ/tests/escala.py" 2 1 | sed 's/^/      /'; sleep 1.5
afirma 'troca de escala refaz as docks' "$DOCAS.map(d=>!!d.fundo.get_effect('beira-vidro')).join()" false,true
foto mista
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
