. "$RAIZ/tests/bloqueio-comum.sh"
G4="$XDG_CONFIG_HOME/gtk-4.0"; ver(){ for _ in $(seq 30); do eval "$2" && break; sleep .1; done; if eval "$2"; then echo "ok    $1"; else echo "FALHA $1"; FALHAS=$((FALHAS+1)); fi; }
js "$EXT._settings.set_boolean('files-style',true); 1" >/dev/null; ver 'ligado, o estilo existe' "[ -s '$G4/gtk.css' ] && [ -s '$G4/beira-arquivos.css' ]"
js "Main.screenShield.lock(false); 1" >/dev/null; for _ in $(seq 40); do [ "$(val 'Main.sessionMode.isLocked')" = true ] && break; sleep .2; done; sleep 1.5
afirma 'tela bloqueada, e a barra desligada' "[Main.sessionMode.isLocked,!!$EXT._ligada].join()" true,false
if [ -s "$G4/gtk.css" ] && [ -s "$G4/beira-arquivos.css" ]; then echo 'ok    bloquear mantem o visual do app Arquivos'; else echo 'FALHA bloquear mantem o visual do app Arquivos'; FALHAS=$((FALHAS+1)); fi
senha; abre 'desbloquear'; espera 'a barra volta' "$INTEIRA" true,false,true,true; sleep .8
ver 'e a linha nao se repete' "[ \$(grep -cF beira-arquivos '$G4/gtk.css') = 1 ]"
js "$EXT.disable(); 1" >/dev/null; ver 'desativar a Beira tira o visual' "[ ! -e '$G4/gtk.css' ] && [ ! -e '$G4/beira-arquivos.css' ]"
semerros
