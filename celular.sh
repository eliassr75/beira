#!/usr/bin/env bash
# Instala o GSConnect, que conversa com o app KDE Connect do celular, e o ativa.
# A senha é pedida pela janela do próprio sistema.
set -euo pipefail
RAIZ=$(cd "$(dirname "$0")" && pwd); GSCONNECT=gsconnect@andyholmes.github.io
if [ ! -d "/usr/share/gnome-shell/extensions/$GSCONNECT" ]; then
    pkexec apt-get install -y gnome-shell-extension-gsconnect >&2
fi
"$RAIZ/lista.py" disabled-extensions remover "$GSCONNECT"
"$RAIZ/lista.py" enabled-extensions adicionar "$GSCONNECT"
