#!/usr/bin/env bash
export LANGUAGE=pt_BR
# Instala e restaura com configuração isolada; o estado final tem de ser igual ao inicial.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; export RAIZ T
XDG_CONFIG_HOME="$T/c" XDG_DATA_HOME="$T/d" XDG_STATE_HOME="$T/s" XDG_CACHE_HOME="$T/k" dbus-run-session -- bash -c '
E="$T/d/gnome-shell/extensions/chromeos-shelf@local"; F=0
ver(){ if eval "$2"; then echo "ok    $1"; else echo "FALHA $1"; F=1; fi; }
estado(){ { gsettings list-recursively org.gnome.shell | grep "^org.gnome.shell .*extensions"; for schema in org.gnome.desktop.interface org.gnome.desktop.wm.preferences org.gnome.desktop.wm.keybindings org.gnome.shell.keybindings org.gnome.mutter.keybindings org.gnome.settings-daemon.plugins.media-keys; do gsettings list-recursively "$schema"; done; } | sort; }
gsettings set org.gnome.shell disable-user-extensions true
gsettings set org.gnome.shell enabled-extensions "[\"ding@rastersoft.com\",\"ubuntu-dock@ubuntu.com\"]"
gsettings set org.gnome.desktop.wm.keybindings close "[\"<Super>q\"]"
gsettings set org.gnome.desktop.interface cursor-theme "Cursor pessoal"
gsettings set org.gnome.desktop.interface gtk-theme "Tema pessoal"
gsettings set org.gnome.desktop.interface accent-color teal
gsettings set org.gnome.desktop.wm.preferences num-workspaces 3
gsettings set org.gnome.desktop.wm.preferences workspace-names "[\"Joana d$(printf "\\047")Arc\"]"
A=$(estado)
# numa versao sem suporte ou com sudo, para antes de mudar qualquer coisa
mkdir -p "$T/falsos" "$T/raiz"
printf "%s\n" "#!/bin/sh" "echo GNOME Shell 46.0" >"$T/falsos/gnome-shell"; printf "%s\n" "#!/bin/sh" "echo 0" >"$T/raiz/id"; chmod +x "$T/falsos/gnome-shell" "$T/raiz/id"
intacto(){ [ "$A" = "$(estado)" ] && [ ! -e "$E" ] && [ ! -e "$T/s/chromeos-shelf" ] && [ ! -e "$T/c/systemd" ]; }
M=$(PATH="$T/falsos:$PATH" "$RAIZ/instalar.sh" 2>&1); R=$?
ver "GNOME antigo: recusa e explica" "[ $R = 1 ] && echo \"\$M\" | grep -q \"GNOME 46\""
ver "GNOME antigo: nada muda" intacto
M=$(PATH="$T/raiz:$PATH" "$RAIZ/instalar.sh" 2>&1); R=$?
ver "com sudo: recusa sem mudar nada" "[ $R = 1 ] && intacto && echo \"\$M\" | grep -q sudo"
"$RAIZ/instalar.sh" >/dev/null; "$RAIZ/instalar.sh" >/dev/null
ver "arquivos instalados" "[ -f $E/schemas/gschemas.compiled ]"
ver "extensao ligada uma vez" "[ $(gsettings get org.gnome.shell enabled-extensions | grep -o chromeos-shelf | wc -l) = 1 ]"
ver "dock do Ubuntu desligada" "gsettings get org.gnome.shell disabled-extensions | grep -q ubuntu-dock"
ver "extensoes de usuario liberadas" "[ $(gsettings get org.gnome.shell disable-user-extensions) = false ]"
"$E/ferramentas/janelas.py" aplicar
ver "layout dos botoes aplicado" "gsettings get org.gnome.desktop.wm.preferences button-layout | grep -q close,minimize,maximize:"
"$E/ferramentas/janelas.py" desfazer
D="$T/c/gtk-4.0"; mkdir -p "$D"
printf "button { color: red; }" >"$T/original"
printf "%s\n" "@import url(\"beira-arquivos.css\"); /* Beira */" >"$D/gtk.css"
cat "$T/original" >>"$D/gtk.css"; cp "$RAIZ/extension/nautilus.css" "$D/beira-arquivos.css"
cp "$D/gtk.css" "$T/importado"
ver "ajustes do portal instalados" "[ $(find $T/c/systemd -name chromeos-shelf.conf | wc -l) = 2 ]"
"$RAIZ/restaurar.sh" >/dev/null
ver "ajustes do portal removidos" "[ -z \"\$(find $T/c/systemd/user -mindepth 1)\" ]"
ver "restaurar preserva CSS sem quebra final" "cmp -s $D/gtk.css $T/original && [ ! -e $D/beira-arquivos.css ]"
cp "$T/importado" "$D/gtk.css"; echo pessoal >"$D/beira-arquivos.css"
ver "configuracao igual a inicial" "[ \"\$A\" = \"\$(estado)\" ]"
ver "arquivos removidos" "[ ! -e $E ]"
"$RAIZ/instalar.sh" >/dev/null
# como se a barra estivesse com as mesas e a cor de destaque ligadas, e a restauracao fosse por TTY
S="gsettings --schemadir $E/schemas set org.gnome.shell.extensions.chromeos-shelf"
$S accent-before teal; $S desks-before "{\"dinamicas\":true,\"quantas\":3,\"nomes\":[\"Joana d\u0027Arc\"]}"
gsettings set org.gnome.mutter dynamic-workspaces false; gsettings set org.gnome.desktop.wm.preferences num-workspaces 7
"$E/ferramentas/restaurar.sh" >/dev/null
ver "restaurar preserva folha pessoal" "grep -qx pessoal $D/beira-arquivos.css && cmp -s $D/gtk.css $T/importado"
mv "$D" "$D-tema"; ln -s "$D-tema" "$D"; cp "$RAIZ/extension/nautilus.css" "$D/beira-arquivos.css"
ver "restaurar devolve destaque e areas de trabalho" "[ \"\$(gsettings get org.gnome.desktop.interface accent-color; gsettings get org.gnome.mutter dynamic-workspaces; gsettings get org.gnome.desktop.wm.preferences num-workspaces)\" = \"\$(printf \"\\047teal\\047\\ntrue\\n3\")\" ]"
ver "e os nomes delas" "gsettings get org.gnome.desktop.wm.preferences workspace-names | grep -q Arc"
ver "restaurar pela tela de preferencias" "[ \"\$A\" = \"\$(estado)\" ] && [ ! -e $E ]"
# fonte e icones, com arquivos falsos no lugar dos downloads
I="org.gnome.desktop.interface"; C="$T/cache"; mkdir -p "$C/icones"; echo falsa >"$C/GoogleSansFlex.ttf"; echo lic >"$C/OFL.txt"
printf "%s\n" "#!/bin/bash" "for v in \"\" -dark -light; do mkdir -p \"\$2/Tela-circle\$v\"; echo t >\"\$2/Tela-circle\$v/index.theme\"; done" >"$C/icones/install.sh"; chmod +x "$C/icones/install.sh"
gsettings set $I color-scheme prefer-dark; gsettings set $I icon-theme Yaru-blue-dark; gsettings set $I font-name "Ubuntu Sans 11"
"$RAIZ/instalar.sh" >/dev/null; VISUAL_CACHE="$C" "$RAIZ/visual.sh" aplicar >/dev/null; VISUAL_CACHE="$C" "$RAIZ/visual.sh" aplicar >/dev/null
ver "fonte e icones aplicados" "[ \"\$(gsettings get $I font-name | tr -d \\\\047)|\$(gsettings get $I icon-theme | tr -d \\\\047)\" = \"Google Sans Flex 11|Tela-circle-dark\" ]"
fonte(){ gsettings get $I font-name | tr -d "\047"; }
"$E/ferramentas/visual.sh" sem-fonte >/dev/null
ver "desligar devolve a fonte e mantem os icones" "[ \"\$(fonte)\" = \"Ubuntu Sans 11\" ] && gsettings get $I icon-theme | grep -q Tela-circle-dark"
gsettings set $I font-name "Ubuntu Sans 13"
VISUAL_CACHE=/nao-existe "$E/ferramentas/visual.sh" fonte >/dev/null
ver "religar nao baixa de novo e mantem o tamanho" "[ \"\$(fonte)\" = \"Google Sans Flex 13\" ]"
"$E/ferramentas/visual.sh" sem-fonte >/dev/null
ver "desligar devolve o tamanho mais recente" "[ \"\$(fonte)\" = \"Ubuntu Sans 13\" ]"
gsettings set $I font-name "Ubuntu Sans 11"; "$E/ferramentas/visual.sh" fonte >/dev/null
"$E/ferramentas/restaurar.sh" >/dev/null
ver "restaurar preserva pasta vinculada" "cmp -s $D/gtk.css $T/importado && [ -f $D/beira-arquivos.css ]"
ver "restaurar devolve fonte e icones" "[ \"\$(gsettings get $I font-name | tr -d \\\\047)|\$(gsettings get $I icon-theme | tr -d \\\\047)\" = \"Ubuntu Sans 11|Yaru-blue-dark\" ]"
ver "arquivos visuais removidos" "[ -z \"\$(find $T/d/icons $T/d/fonts -mindepth 1 2>/dev/null)\" ]"
# os do tema macOS, tambem falsos; baixar nao troca nada, quem aplica e a tela de configuracoes
echo falsa >"$C/Inter.ttf"; sed -i "s/Tela-circle/WhiteSur/g" "$C/icones/install.sh"; "$RAIZ/instalar.sh" >/dev/null
VISUAL_CACHE="$C" "$E/ferramentas/visual.sh" baixar-fonte macos >/dev/null; VISUAL_CACHE="$C" "$E/ferramentas/visual.sh" baixar-icones macos >/dev/null
ver "baixar os do macOS nao troca os atuais" "[ \"\$(gsettings get $I font-name | tr -d \\\\047)|\$(gsettings get $I icon-theme | tr -d \\\\047)\" = \"Ubuntu Sans 11|Yaru-blue-dark\" ] && [ -f $T/d/icons/WhiteSur-dark/index.theme ] && [ -f $T/d/fonts/chromeos-shelf/Inter.ttf ]"
gsettings set $I font-name "Inter 11"; gsettings set $I icon-theme WhiteSur-dark; "$E/ferramentas/restaurar.sh" >/dev/null
ver "restaurar desfaz os do macOS" "[ \"\$(gsettings get $I font-name | tr -d \\\\047)|\$(gsettings get $I icon-theme | tr -d \\\\047)\" = \"Ubuntu Sans 11|Yaru-blue-dark\" ] && [ -z \"\$(find $T/d/icons $T/d/fonts -mindepth 1 2>/dev/null)\" ]"
sed -i "s/WhiteSur/Tela-circle/g" "$C/icones/install.sh"
mkdir -p "$T/d/icons/Tela-circle-dark"; echo meu >"$T/d/icons/Tela-circle-dark/meu"
"$RAIZ/instalar.sh" >/dev/null; VISUAL_CACHE="$C" "$RAIZ/visual.sh" aplicar >/dev/null; gsettings set $I font-name "Outra 12"; "$RAIZ/restaurar.sh" >/dev/null
ver "preserva tema que ja existia" "[ -f $T/d/icons/Tela-circle-dark/meu ]"
ver "nao desfaz fonte trocada depois" "gsettings get $I font-name | grep -q Outra"
exit $F'
