S="$EXT._settings"
janela org.cros.Um 1; sleep 2.5
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
C='let r=[]; const v=a=>{if(a.has_style_class_name?.("beira-placa")&&a.mapped)r.push(a); a.get_children().forEach(v)}; v(Main.uiGroup);'
afirma 'desligado de fabrica' "$C r.length" 0
js "$S.set_boolean('uniform-icons',true); 1" >/dev/null; sleep 1.2; foto placas-dock
afirma 'placas quadradas e iguais na dock' "$C [r.length>=3,new Set(r.map(a=>a.width+'x'+a.height)).size].join()" true,1
afirma 'app sem icone ganha a inicial' "$C r.some(a=>a.child.text==='O')" true
for t in 20 40 64; do js "$S.set_int('dock-icon-size',$t); 1" >/dev/null; sleep .9; foto placas-$t; afirma "acompanha o tamanho $t" "$C r.every(a=>a.width===a.height)&&r[0].width<=$t&&r[0].width>=16" true; done
js "$S.reset('dock-icon-size'); 1" >/dev/null; sleep .8; js "$EXT._barras.principal.launcher._painel.menu.open(); 1" >/dev/null; sleep 1.2; foto placas-launcher
afirma 'no launcher tambem' "$C r.filter(a=>a.width===62).length>20" true
js "$S.reset('uniform-icons'); 1" >/dev/null; sleep 1; afirma 'desligar devolve os icones' "$C r.length" 0
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
