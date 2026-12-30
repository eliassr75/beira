S="$EXT._settings"; B="$EXT._barras"; D="$B.principal.barra"; P="$B.principal.launcher.painel"
tema(){ js "$S.set_string('shelf-layout','$1')" >/dev/null; sleep 1; }
js "$S.set_int('dock-icon-size',50)" >/dev/null
tema macos
janela org.cros.Muitas 13; sleep 2
js 'global.muitas=global.get_window_actors().map(a=>a.meta_window).filter(w=>w.get_title()?.startsWith("org.cros.Muitas ")); for(let w of global.muitas) w.minimize(); 1' >/dev/null; sleep 1
afirma 'excedentes agrupadas' "$D._miniaturas.get_last_child()?.label" +3
js "$D._miniaturas.get_last_child().emit('clicked',1)" >/dev/null; sleep .5; foto excedentes
js "let m=Main.uiGroup.get_children().find(a=>a.visible && a._delegate?.sourceActor===$D._miniaturas.get_last_child())?._delegate; m?.firstMenuItem?.activate(null); 1" >/dev/null; sleep .7
afirma 'restaura uma excedente' "global.muitas.filter(w=>!w.minimized).length" 1
afirma 'lixeira inicialmente vazia' "$D._lixeira.child.icon_name" user-trash
echo teste >"$HOME/beira-teste.txt"
gio trash "$HOME/beira-teste.txt"
for _ in $(seq 30); do [ "$(val "$D._lixeira.child.icon_name")" = user-trash-full ] && break; sleep .2; done
afirma 'lixeira cheia' "$D._lixeira.child.icon_name" user-trash-full
rm "$XDG_DATA_HOME/Trash/files/beira-teste.txt" "$XDG_DATA_HOME/Trash/info/beira-teste.txt.trashinfo"
for _ in $(seq 30); do [ "$(val "$D._lixeira.child.icon_name")" = user-trash ] && break; sleep .2; done
afirma 'lixeira volta ao estado vazio' "$D._lixeira.child.icon_name" user-trash
tema chromeos
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
