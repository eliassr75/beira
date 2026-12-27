BOX='Main.layoutManager.panelBox'; P='Main.panel'
AREA='let w=Main.layoutManager.getWorkAreaForMonitor(0); [w.x,w.y,w.width,w.height].join()'
val "global.nAtores=()=>{let n=0;const v=a=>{n++;a.get_children().forEach(v)};v($P);return n}; global.n0=global.nAtores()" >/dev/null
for _ in $(seq 20); do js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .15; js "Main.extensionManager.enableExtension('$UUID')" >/dev/null; sleep .15; done; sleep 2
afirma '20 ciclos sem sobra de atores' "Math.abs(global.nAtores()-global.n0)<=2" true
js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep 1; foto desativada
afirma 'desativar volta ao topo' "[$BOX.y,$BOX.height].join()" 0,32
afirma 'desativar devolve a ordem' "[$P._centerBox.contains($P.statusArea.dateMenu.container),$P.statusArea.activities.container.visible,Main.overview.dash.visible,$P.statusArea.quickSettings.menu._boxPointer._userArrowSide,$P._leftBox.get_n_children()].join()" "true,true,true,0,$(val "$P._leftBox.get_children().filter(c=>c.get_parent()).length")"
if grep -nE "$UUID|ensure_style" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
