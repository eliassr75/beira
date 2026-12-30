#!/usr/bin/env bash
# Remove a Beira e devolve a dock do Ubuntu. Funciona também por TTY (Ctrl+Alt+F3).
set -euo pipefail
if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ]; then exec dbus-run-session -- "$0" "$@"; fi
RAIZ=$(cd "$(dirname "$0")" && pwd); UUID=chromeos-shelf@local
DESTINO=${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf
# Em português ou, nos outros idiomas, em inglês.
dizer(){ case "${LANGUAGE:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in pt*) echo "$1" ;; *) echo "$2" ;; esac; }
if [ -d "$BACKUP/janelas" ]; then "$RAIZ/janelas.py" desfazer; fi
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
python3 -I - "${XDG_CONFIG_HOME:-$HOME/.config}/gtk-4.0" <<'PYTHON'
from pathlib import Path
import sys

gtk = Path(sys.argv[1])
css, folha = gtk / 'gtk.css', gtk / 'beira-arquivos.css'
linha = b'@import url("beira-arquivos.css"); /* Beira */'
cabecalho = '/* Visual da Beira no app Arquivos. Tudo aqui vale só para a janela dele. */\n'.encode()
if gtk.is_symlink() or css.is_symlink() or folha.is_symlink() or not css.is_file():
    sys.exit()
linhas = css.read_bytes().split(b'\n')
if linha not in linhas:
    sys.exit()
if folha.exists() and (not folha.is_file() or not folha.read_bytes().startswith(cabecalho)):
    sys.exit()
resto = b'\n'.join(l for l in linhas if l != linha)
if resto:
    css.write_bytes(resto)
else:
    css.unlink()
folha.unlink(missing_ok=True)
PYTHON
SYSTEMD=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
for d in xdg-desktop-portal.service.d graphical-session.target.d; do
    rm -f "$SYSTEMD/$d/chromeos-shelf.conf"
    rmdir --ignore-fail-on-non-empty "$SYSTEMD/$d" 2>/dev/null || true
done
systemctl --user daemon-reload || true
rm -rf "$DESTINO" "$BACKUP"
dizer "Restaurado. Saia da sessão e entre de novo para concluir." "Restored. Log out and back in to finish."
