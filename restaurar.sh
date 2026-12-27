#!/usr/bin/env bash
# Remove a Barra ChromeOS e devolve a dock do Ubuntu. Funciona também por TTY (Ctrl+Alt+F3).
set -euo pipefail
if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ]; then exec dbus-run-session -- "$0" "$@"; fi
RAIZ=$(cd "$(dirname "$0")" && pwd); UUID=chromeos-shelf@local
DESTINO=${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf
"$RAIZ/visual.sh" desfazer
"$RAIZ/lista.py" enabled-extensions remover "$UUID"
if ! grep -qs ubuntu-dock "$BACKUP/disabled-extensions"; then
    "$RAIZ/lista.py" disabled-extensions remover ubuntu-dock@ubuntu.com
fi
if [ -f "$BACKUP/disable-user-extensions" ]; then
    gsettings set org.gnome.shell disable-user-extensions "$(cat "$BACKUP/disable-user-extensions")"
fi
SYSTEMD=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
for d in xdg-desktop-portal.service.d graphical-session.target.d; do
    rm -f "$SYSTEMD/$d/chromeos-shelf.conf"
    rmdir --ignore-fail-on-non-empty "$SYSTEMD/$d" 2>/dev/null || true
done
systemctl --user daemon-reload || true
rm -rf "$DESTINO" "$BACKUP"
echo "Restaurado. Saia da sessão e entre de novo para concluir."
