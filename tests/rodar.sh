#!/usr/bin/env bash
# Com LOJA=1, testa o pacote do site de extensões em vez da pasta extension/.
# Uso: tests/rodar.sh <script-de-casos.sh>   Roda num GNOME invisível, com configuração e D-Bus próprios.
set -u
[ "$(basename "${1:-}")" = caso-boasvindas.sh ] && export BOAS_VINDAS=1
RAIZ=$(cd "$(dirname "$0")/.." && pwd); CASOS=$(realpath "$1")
# Os testes esperam os textos em português; caso-ingles.sh, em inglês.
export LANGUAGE=pt_BR; [ "$(basename "${1:-}")" = caso-ingles.sh ] && export LANGUAGE=en
export RAIZ CASOS SAIDA=${SAIDA:-$(mktemp -d)} UUID=chromeos-shelf@local LOJA=${LOJA:-0}
[ "$(basename "${1:-}")" = caso-loja.sh ] && export LOJA=1 BOAS_VINDAS=1 DESATIVADAS="['ding@rastersoft.com']"
[ "$LOJA" = 1 ] && UUID=beira@eliassr75.github.io
if [[ "$(basename "$CASOS")" = caso-lixeira-mac.sh || "$(basename "$CASOS")" = caso-excedentes.sh ]]; then
    # O GVfs pode ignorar a lixeira de uma montagem interna como tmpfs.
    export TMPDIR="$HOME"
fi
T=$(mktemp -d); mkdir -p "$T"/{config,data/applications,data/gnome-shell/extensions,cache,state,run} "$SAIDA"; chmod 700 "$T/run"
# Se o tempo acabar no meio, o GNOME e os serviços deste teste não podem ficar para trás.
encerrar(){
    local p
    for p in $(grep -lzsxF "XDG_RUNTIME_DIR=$T/run" /proc/[0-9]*/environ 2>/dev/null | grep -oE '[0-9]+'); do kill -9 "$p" 2>/dev/null; done
    fusermount3 -uz "$T/run/doc" 2>/dev/null; rm -rf "$T"
}
trap encerrar EXIT
if [ "${SEM_EXTENSAO:-0}" = 0 ]; then
    if [ "$LOJA" = 1 ]; then
        "$RAIZ/empacotar.py" "$T/pacote.zip" >/dev/null || exit 1
        python3 -m zipfile -e "$T/pacote.zip" "$T/data/gnome-shell/extensions/$UUID" || exit 1
    else
        cp -r "$RAIZ/extension" "$T/data/gnome-shell/extensions/$UUID"
    fi
    glib-compile-schemas "$T/data/gnome-shell/extensions/$UUID/schemas" || exit 1
fi
if [[ "$(basename "$CASOS")" = caso-lixeira-mac.sh || "$(basename "$CASOS")" = caso-excedentes.sh ]]; then
    export HOME="$T"
    unset TMPDIR
    mkdir -p "$T"/data/Trash/{files,info}
fi
env -u WAYLAND_DISPLAY -u DISPLAY XDG_CURRENT_DESKTOP=ubuntu:GNOME GNOME_SHELL_SESSION_MODE=ubuntu \
    XDG_CONFIG_HOME="$T/config" XDG_DATA_HOME="$T/data" XDG_CACHE_HOME="$T/cache" XDG_STATE_HOME="$T/state" XDG_RUNTIME_DIR="$T/run" \
    timeout "${LIMITE:-100}" dbus-run-session -- bash "$RAIZ/tests/sessao.sh" 2>"$SAIDA/dbus.log"
