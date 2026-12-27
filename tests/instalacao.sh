#!/usr/bin/env bash
# Instala e restaura com configuração isolada; o estado final tem de ser igual ao inicial.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; export RAIZ T
XDG_CONFIG_HOME="$T/c" XDG_DATA_HOME="$T/d" XDG_STATE_HOME="$T/s" XDG_CACHE_HOME="$T/k" dbus-run-session -- bash -c '
E="$T/d/gnome-shell/extensions/chromeos-shelf@local"; F=0
ver(){ if eval "$2"; then echo "ok    $1"; else echo "FALHA $1"; F=1; fi; }
estado(){ gsettings list-recursively org.gnome.shell | grep -E "extensions" | grep "^org.gnome.shell " | sort; }
gsettings set org.gnome.shell disable-user-extensions true
gsettings set org.gnome.shell enabled-extensions "[\"ding@rastersoft.com\",\"ubuntu-dock@ubuntu.com\"]"
A=$(estado)
"$RAIZ/instalar.sh" >/dev/null; "$RAIZ/instalar.sh" >/dev/null
ver "arquivos instalados" "[ -f $E/schemas/gschemas.compiled ]"
ver "extensao ligada uma vez" "[ $(gsettings get org.gnome.shell enabled-extensions | grep -o chromeos-shelf | wc -l) = 1 ]"
ver "dock do Ubuntu desligada" "gsettings get org.gnome.shell disabled-extensions | grep -q ubuntu-dock"
ver "extensoes de usuario liberadas" "[ $(gsettings get org.gnome.shell disable-user-extensions) = false ]"
ver "ajustes do portal instalados" "[ $(find $T/c/systemd -name chromeos-shelf.conf | wc -l) = 2 ]"
"$RAIZ/restaurar.sh" >/dev/null
ver "ajustes do portal removidos" "[ -z \"\$(find $T/c/systemd/user -mindepth 1)\" ]"
ver "configuracao igual a inicial" "[ \"\$A\" = \"\$(estado)\" ]"
ver "arquivos removidos" "[ ! -e $E ]"
"$RAIZ/instalar.sh" >/dev/null; "$E/ferramentas/restaurar.sh" >/dev/null
ver "restaurar pela tela de preferencias" "[ \"\$A\" = \"\$(estado)\" ] && [ ! -e $E ]"
exit $F'
