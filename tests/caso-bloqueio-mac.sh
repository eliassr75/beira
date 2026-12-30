. "$RAIZ/tests/bloqueio-comum.sh"
js "$S.set_boolean('lock-screen-style',true); $S.set_string('shelf-layout','macos');1" >/dev/null; sleep 1
js "$EXT._barras._topo.buscar(); 1" >/dev/null; sleep .5
bloquear
foto bloqueio-mac
afirma 'relogio macOS no dialogo nativo' "$D.has_style_class_name('beira-bloqueio-mac')" true
afirma 'bloqueio remove dock e busca' "[Main.screenShield.locked,!!$EXT._barras,!!Main.panel.statusArea['beira-sistema']].join()" true,false,false
senha; abre 'desbloqueia'; sleep 1
afirma 'volta ao tema macOS' "[$EXT._barras.principal.barra.flutuante,Main.layoutManager.panelBox.y].join()" true,0
semerros
