S="$EXT._settings"; I=org.gnome.desktop.interface; DM="Main.panel.statusArea.quickSettings._darkMode.quickSettingsItems[0]"
tema(){ local o; o=$(gsettings get $I icon-theme | tr -d "'"); if [ "$o" = "$2" ]; then echo "ok    $1"; else echo "FALHA $1: obtido [$o], esperado [$2]"; FALHAS=$((FALHAS+1)); fi; }
gsettings set $I gtk-theme Yaru-blue-dark; gsettings set $I icon-theme Yaru-blue-dark; sleep .8
js "$DM._toggleMode()" >/dev/null; sleep 1; tema 'sem tema escolhido, nao interfere' Yaru-blue
js "$DM._toggleMode()" >/dev/null; sleep 1
js "$S.set_string('icon-theme','Tela-circle')" >/dev/null; gsettings set $I icon-theme Tela-circle-dark; sleep .8
js "$DM._toggleMode()" >/dev/null; sleep 1; tema 'estilo claro mantem os icones' Tela-circle
js "$DM._toggleMode()" >/dev/null; sleep 1; tema 'estilo escuro mantem os icones' Tela-circle-dark
gsettings set $I accent-color green; gsettings set $I icon-theme Yaru-viridian-dark; sleep 1; tema 'cor de destaque mantem os icones' Tela-circle-dark
gsettings set $I icon-theme Papirus; sleep 1; tema 'respeita outro tema escolhido' Papirus
js "$DM._toggleMode()" >/dev/null; sleep 1; o=$(gsettings get $I icon-theme); case $o in *Tela*) echo "FALHA voltou ao tema antigo: $o"; FALHAS=$((FALHAS+1));; *) echo 'ok    nao volta ao tema antigo';; esac
if grep -nE "$UUID" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
