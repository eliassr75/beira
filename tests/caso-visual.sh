# Cada tema da Beira guarda a sua fonte e os seus ícones.
S="$EXT._settings"; I=org.gnome.desktop.interface
le(){ echo "$(gsettings get $I font-name)|$(gsettings get $I icon-theme)" | tr -d "'"; }
igual(){ for _ in $(seq 30); do [ "$(le)" = "$2" ] && break; sleep .15; done; if [ "$(le)" = "$2" ]; then echo "ok    $1"; else echo "FALHA $1: $(le)"; FALHAS=$((FALHAS+1)); fi; }
mapa(){ js "$S.set_value('$1', new imports.gi.GLib.Variant('a{ss}',{chromeos:'$2',macos:'$3'})); 1" >/dev/null; }
tema(){ js "$S.set_string('shelf-layout','$1'); 1" >/dev/null; }
gsettings set $I font-name 'Ubuntu Sans 13'; gsettings set $I accent-color blue; gsettings set $I color-scheme prefer-dark; sleep .6
gsettings set $I icon-theme Yaru-blue-dark; sleep .5
tema macos; sleep .8; igual 'sem escolha, nada muda' 'Ubuntu Sans 13|Yaru-blue-dark'
mapa font-by-theme 'Ubuntu Sans' 'Adwaita Sans'; mapa icons-by-theme Yaru Adwaita
tema chromeos; igual 'volta com a cor de destaque' 'Ubuntu Sans 13|Yaru-blue-dark'
tema macos; igual 'fonte e icones do macOS, no mesmo tamanho' 'Adwaita Sans 13|Adwaita'
mapa icons-by-theme Yaru NaoExiste; tema chromeos; igual 'de novo no ChromeOS' 'Ubuntu Sans 13|Yaru-blue-dark'
tema macos; igual 'tema que sumiu nao e aplicado' 'Adwaita Sans 13|Yaru-blue-dark'
