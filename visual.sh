#!/usr/bin/env bash
# Fonte Google Sans Flex e ícones Tela Circle, só para este usuário.
# Uso: visual.sh aplicar|desfazer   Baixa cerca de 16 MB dos repositórios dos autores.
set -euo pipefail
DADOS=${XDG_DATA_HOME:-$HOME/.local/share}
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf/visual
FONTES=$DADOS/fonts/chromeos-shelf; ICONES=$DADOS/icons
ESQUEMAS=$DADOS/gnome-shell/extensions/chromeos-shelf@local/schemas
I=org.gnome.desktop.interface; FONTE='Google Sans Flex'; TEMA=Tela-circle
OFL=https://raw.githubusercontent.com/google/fonts/main/ofl/googlesansflex
TELA=https://codeload.github.com/vinceliuice/Tela-circle-icon-theme/tar.gz/ee3cf47bcb05c3d99a0860b54254d2ff3d1d2c69
SHA=a9ac770798857d5e8ac593ced42b22e40a7c08cec98319f92b0eccc2783a77ba
texto(){ gsettings get "$I" "$1" | sed "s/^'//; s/'\$//"; }

aplicar(){
    [ -d "$ESQUEMAS" ] || { echo "Instale a barra antes, com ./instalar.sh" >&2; exit 1; }
    T=$(mktemp -d); trap 'rm -rf "${T:?}"' EXIT
    if [ -n "${VISUAL_CACHE:-}" ]; then
        cp -r "$VISUAL_CACHE/." "$T/"
    else
        echo "Baixando a fonte e os ícones…"
        curl -fsSL "$OFL/GoogleSansFlex%5BROND,opsz,slnt,wdth,wght%5D.ttf" -o "$T/GoogleSansFlex.ttf"
        echo "$SHA  $T/GoogleSansFlex.ttf" | sha256sum -c --quiet
        curl -fsSL "$OFL/OFL.txt" -o "$T/OFL.txt"
        mkdir "$T/icones"; curl -fsSL "$TELA" | tar xz -C "$T/icones" --strip-components=1
    fi
    mkdir -p "$BACKUP"
    [ -f "$BACKUP/font-name" ] || texto font-name > "$BACKUP/font-name"
    [ -f "$BACKUP/icon-theme" ] || texto icon-theme > "$BACKUP/icon-theme"
    install -Dm644 -t "$FONTES" "$T/GoogleSansFlex.ttf" "$T/OFL.txt"
    fc-cache "$FONTES" || true
    # Não substitui nem apaga depois um Tela Circle que a pessoa já tinha.
    if [ -f "$BACKUP/icones-nossos" ] || ! compgen -G "$ICONES/$TEMA*" >/dev/null; then
        touch "$BACKUP/icones-nossos"
        mkdir -p "$ICONES"
        "$T/icones/install.sh" -d "$ICONES" >/dev/null
    fi
    tamanho=$(texto font-name | grep -oE '[0-9.]+$' || echo 11)
    gsettings set "$I" font-name "$FONTE $tamanho"
    gsettings --schemadir "$ESQUEMAS" set org.gnome.shell.extensions.chromeos-shelf icon-theme "$TEMA"
    if [ "$(texto color-scheme)" = prefer-dark ]; then TEMA=$TEMA-dark; fi
    gsettings set "$I" icon-theme "$TEMA"
    echo "Fonte e ícones aplicados."
}

desfazer(){
    [ -d "$BACKUP" ] || return 0
    # Só devolve o que ainda está como a barra deixou.
    case "$(texto font-name)" in "$FONTE "*) gsettings set "$I" font-name "$(cat "$BACKUP/font-name")" ;; esac
    case "$(texto icon-theme)" in "$TEMA"|"$TEMA-dark")
        antes=$(cat "$BACKUP/icon-theme")
        # O estilo pode ter mudado de claro para escuro desde então.
        case "$antes" in Yaru*)
            antes=${antes%-dark}
            if [ "$(texto color-scheme)" = prefer-dark ]; then antes=$antes-dark; fi ;;
        esac
        gsettings set "$I" icon-theme "$antes" ;;
    esac
    if [ -d "$ESQUEMAS" ]; then
        gsettings --schemadir "$ESQUEMAS" reset org.gnome.shell.extensions.chromeos-shelf icon-theme || true
    fi
    rm -rf "${FONTES:?}"
    if [ -f "$BACKUP/icones-nossos" ]; then
        rm -rf "${ICONES:?}/${TEMA:?}" "${ICONES:?}/${TEMA:?}-dark" "${ICONES:?}/${TEMA:?}-light"
    fi
    rmdir --ignore-fail-on-non-empty "$DADOS/fonts" "$ICONES" 2>/dev/null || true
    fc-cache || true
    rm -rf "${BACKUP:?}"
    echo "Fonte e ícones anteriores de volta."
}

case "${1:-}" in aplicar|desfazer) "$1" ;; *) echo "uso: $0 aplicar|desfazer" >&2; exit 2 ;; esac
