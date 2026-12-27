#!/usr/bin/env bash
# Instala a Barra ChromeOS só para este usuário. Para desfazer: ./restaurar.sh
set -euo pipefail
RAIZ=$(cd "$(dirname "$0")" && pwd); UUID=chromeos-shelf@local
DESTINO=${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf
SYSTEMD=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
mkdir -p "$DESTINO" "$BACKUP"
if [ ! -f "$BACKUP/disable-user-extensions" ]; then
    gsettings list-recursively org.gnome.shell > "$BACKUP/gnome-shell.txt"
    gsettings get org.gnome.shell disabled-extensions > "$BACKUP/disabled-extensions"
    gsettings get org.gnome.shell disable-user-extensions > "$BACKUP/disable-user-extensions"
fi
cp -r "$RAIZ/extension/." "$DESTINO/"
install -Dm755 -t "$DESTINO/ferramentas" "$RAIZ/restaurar.sh" "$RAIZ/visual.sh" "$RAIZ/lista.py" "$RAIZ/celular.sh" "$RAIZ/texto.sh"
glib-compile-schemas --strict "$DESTINO/schemas"
"$RAIZ/lista.py" enabled-extensions adicionar "$UUID"
"$RAIZ/lista.py" disabled-extensions remover "$UUID"
"$RAIZ/lista.py" disabled-extensions adicionar ubuntu-dock@ubuntu.com
gsettings set org.gnome.shell disable-user-extensions false
# Evita que os apps percam o modo escuro depois de sair e entrar na sessão.
install -Dm644 "$RAIZ/sistema/portal.conf" "$SYSTEMD/xdg-desktop-portal.service.d/chromeos-shelf.conf"
install -Dm644 "$RAIZ/sistema/sessao.conf" "$SYSTEMD/graphical-session.target.d/chromeos-shelf.conf"
systemctl --user daemon-reload || true
echo "Instalada. Saia da sessão e entre de novo para carregar a barra."
