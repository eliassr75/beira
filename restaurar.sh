#!/usr/bin/env bash
# Remove a Beira e devolve a dock do Ubuntu. Funciona também por TTY (Ctrl+Alt+F3).
set -euo pipefail
if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ]; then exec dbus-run-session -- "$0" "$@"; fi
RAIZ=$(cd "$(dirname "$0")" && pwd); UUID=chromeos-shelf@local
DESTINO=${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf
# Em português ou, nos outros idiomas, em inglês.
dizer(){ case "${LANGUAGE:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in pt*) echo "$1" ;; *) echo "$2" ;; esac; }
"$RAIZ/visual.sh" desfazer
# Com a barra em uso, ela mesma devolve isto ao ser desativada; por TTY, não.
E=org.gnome.shell.extensions.chromeos-shelf
if [ -d "$DESTINO/schemas" ]; then
    antes=$(gsettings --schemadir "$DESTINO/schemas" get $E accent-before 2>/dev/null | tr -d "'") || true
    [ -z "$antes" ] || gsettings set org.gnome.desktop.interface accent-color "$antes"
    antes=$(gsettings --schemadir "$DESTINO/schemas" get $E desks-before 2>/dev/null) || true
    case "$antes" in *dinamicas*) python3 -I - "$antes" <<'PY'
import ast, json, subprocess, sys
antes = json.loads(ast.literal_eval(sys.argv[1]))
WM = 'org.gnome.desktop.wm.preferences'
for esquema, chave, valor in (
        ('org.gnome.mutter', 'dynamic-workspaces', json.dumps(antes['dinamicas'])),
        (WM, 'num-workspaces', str(antes['quantas'])),
        (WM, 'workspace-names', json.dumps(antes['nomes'], ensure_ascii=False))):
    subprocess.run(['gsettings', 'set', esquema, chave, valor], check=True)
PY
    esac
fi
"$RAIZ/lista.py" enabled-extensions remover "$UUID"
if ! grep -qs ubuntu-dock "$BACKUP/disabled-extensions"; then
    "$RAIZ/lista.py" disabled-extensions remover ubuntu-dock@ubuntu.com
fi
if [ -f "$BACKUP/disable-user-extensions" ]; then
    gsettings set org.gnome.shell disable-user-extensions "$(cat "$BACKUP/disable-user-extensions")"
fi
# O visual do app Arquivos: só a linha e a folha da Beira.
GTK=${XDG_CONFIG_HOME:-$HOME/.config}/gtk-4.0; LINHA='@import url("beira-arquivos.css"); /* Beira */'
if [ -f "$GTK/gtk.css" ] && [ ! -L "$GTK/gtk.css" ] && grep -qxF "$LINHA" "$GTK/gtk.css"; then
    RESTO=$(grep -vxF "$LINHA" "$GTK/gtk.css"; echo x) || true; RESTO=${RESTO%x}
    if [ -n "${RESTO//[[:space:]]/}" ]; then printf %s "$RESTO" > "$GTK/gtk.css"; else rm "$GTK/gtk.css"; fi
fi
rm -f "$GTK/beira-arquivos.css"
SYSTEMD=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
for d in xdg-desktop-portal.service.d graphical-session.target.d; do
    rm -f "$SYSTEMD/$d/chromeos-shelf.conf"
    rmdir --ignore-fail-on-non-empty "$SYSTEMD/$d" 2>/dev/null || true
done
systemctl --user daemon-reload || true
rm -rf "$DESTINO" "$BACKUP"
dizer "Restaurado. Saia da sessão e entre de novo para concluir." "Restored. Log out and back in to finish."
