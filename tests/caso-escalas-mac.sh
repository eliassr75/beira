S="$EXT._settings"; Q=Main.panel.statusArea.quickSettings; LM=Main.layoutManager
janela org.cros.Um 1; sleep 2.5
js "$S.set_string('shelf-layout','macos'); $S.set_string('desktop-widgets',JSON.stringify([{tipo:'clock',x:0,y:0,tamanho:2},{tipo:'calendar',x:1,y:1,tamanho:2}])); 1" >/dev/null; sleep 1
DENTRO="const dentro=(a,m)=>{const [x,y]=a.get_transformed_position(), [w,h]=a.get_transformed_size(); return x>=m.x-1&&y>=m.y-1&&x+w<=m.x+m.width+1&&y+h<=m.y+m.height+1}; const m0=LM.primaryMonitor;"
DENTRO="${DENTRO//LM/$LM}"
conferir(){ # nome
    N="$EXT._barras.principal.launcher._painel"; D="$EXT._barras.principal.barra"
    afirma "$1: dock na tela" "$DENTRO dentro($D.painel,m0)" true
    afirma "$1: desfoque so a 100%" "!!$D.fundo.get_effect('beira-vidro')" $([ "$1" = 100 ] && echo true || echo false)
    afirma "$1: widgets na tela" "$DENTRO $EXT._widgets._cartoes.every(c=>dentro(c.ator,m0))" true
    js "$N.menu.open(); 1" >/dev/null; sleep .8; foto "launcher-$1"
    afirma "$1: grade sem rolar" "$N._rolagem.vadjustment.upper<=$N._rolagem.vadjustment.page_size" true
    afirma "$1: launcher na tela, sem corte" "$DENTRO [dentro($N.menu.actor,m0),(()=>{const v=$N._paginas.visor, b=$N._paginas.pagina(0).get_first_child().get_last_child(); const [x]=v.get_transformed_position(); return b.get_transformed_position()[0]+b.get_transformed_size()[0]<=x+v.get_transformed_size()[0]+1})()].join()" true,true
    js "$N.menu.close(); $Q.menu.open(); 1" >/dev/null; sleep .8; foto "central-$1"
    afirma "$1: central na tela" "$DENTRO dentro($Q.menu.actor,m0)" true
    js "$Q.menu.close(); 1" >/dev/null; sleep .4
}
PONTO="(()=>{const i=$EXT._barras.principal.apps._box.get_children().map(c=>c.child?._delegate??c.child).find(i=>i?._dot?.visible); const d=i._dot; return [d.width,d.height,Math.round(d.get_transformed_position()[1]*10)/10, $EXT._barras.principal.barra.painel.get_transformed_position()[1]+$EXT._barras.principal.barra.painel.height].join()})()"
for t in 20 32 46 64; do js "$S.set_int('dock-icon-size',$t); 1" >/dev/null; sleep .8; echo "      ponto a $t px: $(val "$PONTO")"; afirma "ponto redondo a $t px" "(p=>{const [w,h,y,f]=p.split(',').map(Number); return w===h&&y+h<=f})($PONTO)" true; done
js "$S.reset('dock-icon-size'); 1" >/dev/null; sleep .6; conferir 100
for e in 1.25 1.5 2; do python3 "$RAIZ/tests/escala.py" $e | sed 's/^/      /'; sleep 1.5; conferir "${e/./}"; done
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
