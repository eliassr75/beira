#!/usr/bin/env bash
# Uso: tests/rodar.sh <script-de-casos.sh>   Roda num GNOME invisível, com configuração e D-Bus próprios.
set -u
[ "$(basename "${1:-}")" = caso-boasvindas.sh ] && export BOAS_VINDAS=1
RAIZ=$(cd "$(dirname "$0")/.." && pwd); CASOS=$(realpath "$1")
# Os testes esperam os textos em português; caso-ingles.sh, em inglês.
export LANGUAGE=pt_BR; [ "$(basename "${1:-}")" = caso-ingles.sh ] && export LANGUAGE=en
export RAIZ CASOS SAIDA=${SAIDA:-$(mktemp -d)} UUID=chromeos-shelf@local
T=$(mktemp -d); mkdir -p "$T"/{config,data/applications,data/gnome-shell/extensions,cache,state,run} "$SAIDA"; chmod 700 "$T/run"
trap 'fusermount3 -uz "$T/run/doc" 2>/dev/null; rm -rf "$T"' EXIT
if [ "${SEM_EXTENSAO:-0}" = 0 ]; then
    cp -r "$RAIZ/extension" "$T/data/gnome-shell/extensions/$UUID"
    glib-compile-schemas "$T/data/gnome-shell/extensions/$UUID/schemas" || exit 1
fi
env -u WAYLAND_DISPLAY -u DISPLAY XDG_CURRENT_DESKTOP=ubuntu:GNOME GNOME_SHELL_SESSION_MODE=ubuntu \
    XDG_CONFIG_HOME="$T/config" XDG_DATA_HOME="$T/data" XDG_CACHE_HOME="$T/cache" XDG_STATE_HOME="$T/state" XDG_RUNTIME_DIR="$T/run" \
    timeout "${LIMITE:-100}" dbus-run-session -- bash "$RAIZ/tests/sessao.sh" 2>"$SAIDA/dbus.log"
