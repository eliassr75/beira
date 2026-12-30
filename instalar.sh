#!/usr/bin/env bash
# Instala a Beira só para este usuário. Para desfazer: ./restaurar.sh
set -euo pipefail
RAIZ=$(cd "$(dirname "$0")" && pwd); UUID=chromeos-shelf@local
DESTINO=${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf
SYSTEMD=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
# Confere tudo antes de mudar: numa versão sem suporte, a barra não carregaria e a dock já estaria desligada.
# Em português ou, nos outros idiomas, em inglês.
dizer(){ case "${LANGUAGE:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in pt*) echo "$1" ;; *) echo "$2" ;; esac; }
# O atualizador mostra só a última linha útil: em inglês, tudo fica numa só.
parar(){ dizer "$1"$'\nNada foi alterado.' "Nothing was changed. $2" >&2; exit 1; }
[ "$(id -u)" != 0 ] || parar "Rode sem sudo: a Beira é instalada só para o seu usuário." "Run without sudo: Beira is installed for your user only."
for c in gnome-shell gsettings glib-compile-schemas python3; do
    command -v "$c" >/dev/null || parar "Falta o programa $c. A Beira precisa do Ubuntu 26.04 com GNOME 50." \
        "The program $c is missing. Beira needs Ubuntu 26.04 with GNOME 50."
done
VERSAO=$(gnome-shell --version | grep -oE '[0-9]+' | head -1 || true)
python3 -c 'import json, sys; sys.exit(sys.argv[2] not in json.load(open(sys.argv[1]))["shell-version"])' \
    "$RAIZ/extension/metadata.json" "$VERSAO" ||
    parar "A Beira precisa do GNOME 50, que vem no Ubuntu 26.04. O seu é o GNOME ${VERSAO:-desconhecido}." \
        "Beira needs GNOME 50, which comes with Ubuntu 26.04. Yours is GNOME ${VERSAO:-unknown}."
mkdir -p "$DESTINO" "$BACKUP"
if [ ! -f "$BACKUP/disable-user-extensions" ]; then
    gsettings list-recursively org.gnome.shell > "$BACKUP/gnome-shell.txt"
    gsettings get org.gnome.shell disabled-extensions > "$BACKUP/disabled-extensions"
    gsettings get org.gnome.shell disable-user-extensions > "$BACKUP/disable-user-extensions"
fi
cp -r "$RAIZ/extension/." "$DESTINO/"
install -Dm755 -t "$DESTINO/ferramentas" "$RAIZ/restaurar.sh" "$RAIZ/visual.sh" "$RAIZ/lista.py" "$RAIZ/janelas.py" "$RAIZ/celular.sh" "$RAIZ/texto.sh" "$RAIZ/atualizar.py" "$RAIZ/relatorio.py"
glib-compile-schemas --strict "$DESTINO/schemas"
"$RAIZ/lista.py" enabled-extensions adicionar "$UUID"
"$RAIZ/lista.py" disabled-extensions remover "$UUID"
"$RAIZ/lista.py" disabled-extensions adicionar ubuntu-dock@ubuntu.com
gsettings set org.gnome.shell disable-user-extensions false
# Evita que os apps percam o modo escuro depois de sair e entrar na sessão.
install -Dm644 "$RAIZ/sistema/portal.conf" "$SYSTEMD/xdg-desktop-portal.service.d/chromeos-shelf.conf"
install -Dm644 "$RAIZ/sistema/sessao.conf" "$SYSTEMD/graphical-session.target.d/chromeos-shelf.conf"
systemctl --user daemon-reload || true
dizer "Instalada. Saia da sessão e entre de novo para carregar a barra." \
    "Installed. Log out and back in to load the shelf."
