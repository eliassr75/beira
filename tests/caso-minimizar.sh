S="$EXT._settings"; APPS="$EXT._barras.principal.apps"; P='Main.panel'
W="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='org.cros.Um 0')"
ICONE="$APPS._box.get_children().find(c=>c.child?.app?.get_windows().includes(w)).child.icon.icon"
# a geometria informada bate com o icone (descontando a barra recolhida)?
CERTO="let w=$W; let [ok,g]=w.get_icon_geometry(); let i=$ICONE; let [x,y]=i.get_transformed_position(); y-=$P.translation_y; ok && Math.abs(g.x-x)<=1 && Math.abs(g.y-y)<=1 && Math.abs(g.width-i.width)<=1 && g.y>=1032"
janela org.cros.Um 1; sleep 2.5
afirma 'janela conhece o seu icone' "$CERTO" true
# amostra a animacao em andamento, ja perto do fim
MEIO="global.meio=null; let w=$W; let a=w.get_compositor_private(); let [,g]=w.get_icon_geometry(); let ac=global.window_manager; w.minimize(); imports.gi.GLib.timeout_add(0,300,()=>{global.meio=[Math.abs(a.x-g.x)<60,Math.abs(a.y-g.y)<60].join(); return false}); 1"
js "$MEIO" >/dev/null; sleep .9; afirma 'minimiza em direcao ao icone' 'global.meio' true,true
js "$W.unminimize()" >/dev/null; sleep .8
for _ in $(seq 20); do [ "$(val "$W.get_compositor_private().scale_x")" = 1 ] && break; sleep .2; done
afirma 'restaura no lugar' "let a=$W.get_compositor_private(); [a.scale_x,a.opacity].join()" 1,255
janela org.cros.Dois 1; sleep 2.5
afirma 'icone andou com outro app aberto' "$CERTO" true
js "global.settings.set_strv('favorite-apps',['org.gnome.Settings.desktop','org.gnome.Nautilus.desktop','org.gnome.Calculator.desktop'])" >/dev/null; sleep 1
afirma 'favoritos mudaram' "$CERTO" true
js "$S.set_string('apps-position','left')" >/dev/null; sleep .8
afirma 'apps a esquerda' "$CERTO" true
js "$S.set_int('shelf-height',60); $S.set_int('icon-size',40)" >/dev/null; sleep .8
afirma 'tamanho mudou' "let w=$W; let [ok,g]=w.get_icon_geometry(); [ok,g.width,g.y>=1020].join()" true,40,true
js "$S.reset('shelf-height'); $S.reset('icon-size'); $S.set_boolean('autohide',true); $W.maximize()" >/dev/null; sleep 1.5
afirma 'barra oculta: destino continua na barra' "[$P.translation_y>0,(()=>{$(echo "$CERTO" | sed -E 's/; ok \&\&/; return ok \&\&/')})()].join()" true,true
js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8
afirma 'desativar limpa os destinos' "$W.get_icon_geometry()[0]" false
if grep -nE "$UUID" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
